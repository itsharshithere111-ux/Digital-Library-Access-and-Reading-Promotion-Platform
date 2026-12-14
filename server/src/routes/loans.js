import { Router } from "express";
import { z } from "zod";
import Book from "../models/Book.js";
import Loan from "../models/Loan.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth, requireRole("student"));

router.get("/me", async (req, res, next) => {
  try {
    const loans = await Loan.find({ student: req.user.id }).populate("book").sort({ createdAt: -1 }).limit(200);
    res.json({ loans });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = z.object({ bookId: z.string().regex(/^[a-f\d]{24}$/i) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Choose a valid book to request." });
    const book = await Book.findById(parsed.data.bookId);
    if (!book) return res.status(404).json({ message: "This book could not be found." });
    const activeLoan = await Loan.exists({
      student: req.user.id,
      book: book.id,
      status: { $in: ["pending", "approved"] },
    });
    if (activeLoan) return res.status(409).json({ message: "You already have an active request for this book." });
    const loan = await Loan.create({ student: req.user.id, book: book.id });
    book.popularity += 1;
    await book.save();
    res.status(201).json({ loan, message: "Borrowing request sent. Check your dashboard for its status." });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id/return", async (req, res, next) => {
  try {
    const loan = await Loan.findOneAndUpdate(
      { _id: req.params.id, student: req.user.id, status: "approved" },
      { $set: { status: "returned", returnedAt: new Date() } },
      { new: true },
    );
    if (!loan) return res.status(404).json({ message: "No active loan was found to return." });
    await Book.findByIdAndUpdate(loan.book, { $inc: { availableCopies: 1 } });
    res.json({ loan, message: "Book returned successfully." });
  } catch (error) {
    next(error);
  }
});

export default router;
