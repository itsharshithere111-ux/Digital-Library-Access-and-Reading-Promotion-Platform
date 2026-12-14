import { Router } from "express";
import { z } from "zod";
import { readFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { del, put } from "@vercel/blob";
import Book from "../models/Book.js";
import Loan from "../models/Loan.js";
import User from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { uploadDirectory, uploadPdf } from "../middleware/uploadPdf.js";

const router = Router();
router.use(requireAuth, requireRole("admin"));

const webUrlSchema = z.string().trim().url().refine(
  (value) => /^https?:\/\//i.test(value),
  "Enter a valid HTTP or HTTPS URL.",
);
const bookSchema = z.object({
  title: z.string().trim().min(1).max(180),
  author: z.string().trim().min(1).max(140),
  isbn: z.string().trim().max(30).optional().default(""),
  category: z.string().trim().min(1).max(80),
  description: z.string().trim().max(1200).optional().default(""),
  coverUrl: webUrlSchema.or(z.literal("")).optional().default(""),
  totalCopies: z.coerce.number().int().min(0).max(10000),
  availableCopies: z.coerce.number().int().min(0).max(10000),
  digitalUrl: webUrlSchema.or(z.literal("")).optional().default(""),
}).refine((book) => book.availableCopies <= book.totalCopies, {
  message: "Available copies cannot exceed total copies.",
  path: ["availableCopies"],
});

async function removeUploadedPdf(blobUrl) {
  const parsedUrl = new URL(blobUrl);
  if (parsedUrl.protocol !== "https:" || !parsedUrl.hostname.endsWith(".public.blob.vercel-storage.com")) {
    throw new Error("Stored PDF URL is not a public Vercel Blob URL.");
  }
  await del(blobUrl);
}

router.get("/stats", async (req, res, next) => {
  try {
    const [books, students, pending, approved, overdue, copies] = await Promise.all([
      Book.countDocuments(),
      User.countDocuments({ role: "student" }),
      Loan.countDocuments({ status: "pending" }),
      Loan.countDocuments({ status: "approved" }),
      Loan.countDocuments({ status: "approved", dueAt: { $lt: new Date() } }),
      Book.aggregate([{ $group: { _id: null, total: { $sum: "$totalCopies" }, available: { $sum: "$availableCopies" } } }]),
    ]);
    res.json({ stats: { books, students, pending, approved, overdue, totalCopies: copies[0]?.total || 0, availableCopies: copies[0]?.available || 0 } });
  } catch (error) {
    next(error);
  }
});

router.get("/loans", async (req, res, next) => {
  try {
    const loans = await Loan.find().populate("book").populate("student", "name email studentId").sort({ createdAt: -1 }).limit(300);
    res.json({ loans });
  } catch (error) {
    next(error);
  }
});

router.patch("/loans/:id/status", async (req, res, next) => {
  try {
    const parsed = z.object({ status: z.enum(["approved", "rejected"]) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Choose approve or reject." });
    const pendingLoan = await Loan.findOne({ _id: req.params.id, status: "pending" });
    if (!pendingLoan) return res.status(404).json({ message: "This request is no longer pending." });

    if (parsed.data.status === "rejected") {
      pendingLoan.status = "rejected";
      pendingLoan.reviewedBy = req.user.id;
      await pendingLoan.save();
      return res.json({ loan: pendingLoan, message: "Request rejected." });
    }

    const book = await Book.findOneAndUpdate(
      { _id: pendingLoan.book, availableCopies: { $gt: 0 } },
      { $inc: { availableCopies: -1 } },
      { new: true },
    );
    if (!book) return res.status(409).json({ message: "No copies are currently available to issue." });
    const claimedLoan = await Loan.findOneAndUpdate(
      { _id: pendingLoan.id, status: "pending" },
      {
        $set: {
          status: "approved",
          reviewedBy: req.user.id,
          borrowedAt: new Date(),
          dueAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      },
      { new: true },
    );
    if (!claimedLoan) {
      await Book.findByIdAndUpdate(book.id, { $inc: { availableCopies: 1 } });
      return res.status(409).json({ message: "This request was already reviewed." });
    }
    res.json({ loan: claimedLoan, message: "Request approved and book issued for 14 days." });
  } catch (error) {
    next(error);
  }
});

router.get("/users", async (req, res, next) => {
  try {
    const users = await User.find({ role: "student" }).select("name email studentId active createdAt").sort({ createdAt: -1 }).limit(500);
    res.json({ users });
  } catch (error) {
    next(error);
  }
});

router.patch("/users/:id/status", async (req, res, next) => {
  try {
    const parsed = z.object({ active: z.boolean() }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Choose an account status." });
    const student = await User.findOne({ _id: req.params.id, role: "student" });
    if (!student) return res.status(404).json({ message: "Student account not found." });
    if (!parsed.data.active && student.active && await Loan.exists({ student: student.id, status: "approved" })) {
      return res.status(409).json({ message: "This student has books to return. Review the active loans before deactivating the account." });
    }
    student.active = parsed.data.active;
    await student.save();
    res.json({ message: `Student account ${student.active ? "activated" : "deactivated"}.` });
  } catch (error) {
    next(error);
  }
});

router.post("/books/:id/digital", uploadPdf.single("pdf"), async (req, res, next) => {
  let blobUrl;
  let saved = false;
  try {
    if (!req.file) return res.status(400).json({ message: "Choose a PDF file to upload." });
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found." });
    const file = await readFile(req.file.path);
    const signature = file.subarray(0, 5).toString("ascii");
    if (signature !== "%PDF-") {
      return res.status(400).json({ message: "The selected file is not a valid PDF." });
    }

    const blob = await put(`books/${book.id}/${randomUUID()}.pdf`, file, {
      access: "public",
      addRandomSuffix: true,
      contentType: "application/pdf",
    });
    blobUrl = blob.url;
    const previousBlobUrl = book.digitalBlobUrl;
    book.digitalBlobUrl = blob.url;
    book.digitalOriginalName = req.file.originalname.slice(0, 180);
    book.digitalUrl = blob.url;
    await book.save();
    saved = true;
    if (previousBlobUrl) await removeUploadedPdf(previousBlobUrl);
    res.json({ book, message: "PDF uploaded and linked to the book." });
  } catch (error) {
    if (blobUrl && !saved) {
      try {
        await removeUploadedPdf(blobUrl);
      } catch (cleanupError) {
        console.error("Could not remove an unlinked PDF from Vercel Blob.", cleanupError);
      }
    }
    next(error);
  } finally {
    if (req.file) {
      try {
        await unlink(req.file.path);
      } catch (error) {
        if (error.code !== "ENOENT") console.error("Could not remove a temporary PDF upload.", error);
      }
    }
  }
});

router.post("/books", async (req, res, next) => {
  try {
    const parsed = bookSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message });
    const book = await Book.create(parsed.data);
    res.status(201).json({ book, message: "Book added to the catalogue." });
  } catch (error) {
    next(error);
  }
});

router.patch("/books/:id", async (req, res, next) => {
  try {
    const parsed = bookSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.issues[0].message });
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found." });
    const issuedCount = book.totalCopies - book.availableCopies;
    if (parsed.data.totalCopies < issuedCount) {
      return res.status(400).json({ message: `At least ${issuedCount} copies are currently issued; total copies cannot be lower.` });
    }
    const previousBlobUrl = book.digitalBlobUrl;
    const previousDigitalUrl = book.digitalUrl;
    book.set({ ...parsed.data, availableCopies: parsed.data.totalCopies - issuedCount });
    if (previousBlobUrl && parsed.data.digitalUrl !== previousDigitalUrl) {
      book.digitalBlobUrl = "";
      book.digitalOriginalName = "";
    }
    await book.save();
    if (previousBlobUrl && parsed.data.digitalUrl !== previousDigitalUrl) {
      await removeUploadedPdf(previousBlobUrl);
    }
    res.json({ book, message: "Book details updated." });
  } catch (error) {
    next(error);
  }
});

router.delete("/books/:id", async (req, res, next) => {
  try {
    const book = await Book.findById(req.params.id);
    if (!book) return res.status(404).json({ message: "Book not found." });
    if (book.availableCopies < book.totalCopies) {
      return res.status(409).json({ message: "Return all issued copies before removing this book." });
    }
    await book.deleteOne();
    if (book.digitalBlobUrl) await removeUploadedPdf(book.digitalBlobUrl);
    res.json({ message: "Book removed from the catalogue." });
  } catch (error) {
    next(error);
  }
});

export default router;
