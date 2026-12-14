import { Router } from "express";
import Book from "../models/Book.js";

const router = Router();

router.get("/", async (req, res, next) => {
  try {
    const search = String(req.query.search || "").trim();
    const category = String(req.query.category || "").trim();
    const filter = {};
    if (search) filter.$text = { $search: search };
    if (category && category !== "All") filter.category = category;
    let query = Book.find(filter);
    if (req.query.sort === "availability") query = query.sort({ availableCopies: -1, title: 1 });
    else if (req.query.sort === "popular") query = query.sort({ popularity: -1, title: 1 });
    else query = query.sort({ title: 1 });
    res.json({ books: await query.limit(100) });
  } catch (error) {
    next(error);
  }
});

export default router;
