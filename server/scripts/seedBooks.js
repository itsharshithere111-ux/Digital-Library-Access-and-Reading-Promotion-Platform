import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/db.js";
import Book from "../src/models/Book.js";

dotenv.config({ path: new URL("../.env", import.meta.url) });

const books = [
  {
    title: "Pride and Prejudice",
    author: "Jane Austen",
    category: "Literature",
    isbn: "9780141439518",
    description: "A sparkling story of first impressions, family, and finding love on one's own terms.",
    coverUrl: "https://images.unsplash.com/photo-1544947950-fa07a98d237f?auto=format&fit=crop&w=640&q=85",
    digitalUrl: "https://www.gutenberg.org/files/1342/1342-h/1342-h.htm",
    totalCopies: 5,
    availableCopies: 5,
    popularity: 96,
  },
  {
    title: "The Time Machine",
    author: "H. G. Wells",
    category: "Science",
    isbn: "9780451530707",
    description: "A pioneering journey through time that asks what the future might make of humanity.",
    coverUrl: "https://images.unsplash.com/photo-1512820790803-83ca734da794?auto=format&fit=crop&w=640&q=85",
    digitalUrl: "https://www.gutenberg.org/files/35/35-h/35-h.htm",
    totalCopies: 4,
    availableCopies: 4,
    popularity: 88,
  },
  {
    title: "Frankenstein",
    author: "Mary Shelley",
    category: "Literature",
    isbn: "9780486282114",
    description: "A landmark novel about scientific ambition, responsibility, and the need for connection.",
    coverUrl: "https://images.unsplash.com/photo-1519682337058-a94d519337bc?auto=format&fit=crop&w=640&q=85",
    digitalUrl: "https://www.gutenberg.org/files/84/84-h/84-h.htm",
    totalCopies: 3,
    availableCopies: 3,
    popularity: 82,
  },
  {
    title: "The Art of Statistics",
    author: "David Spiegelhalter",
    category: "Mathematics",
    isbn: "9781541618510",
    description: "An accessible guide to understanding data, evidence, uncertainty, and statistical thinking.",
    coverUrl: "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=640&q=85",
    totalCopies: 6,
    availableCopies: 6,
    popularity: 76,
  },
  {
    title: "A Brief History of Time",
    author: "Stephen Hawking",
    category: "Science",
    isbn: "9780553380163",
    description: "A landmark introduction to the big questions of cosmology and the nature of the universe.",
    coverUrl: "https://images.unsplash.com/photo-1462331940025-496dfbfc7564?auto=format&fit=crop&w=640&q=85",
    totalCopies: 5,
    availableCopies: 5,
    popularity: 94,
  },
  {
    title: "The Elements of Style",
    author: "William Strunk Jr.",
    category: "Education",
    isbn: "9780205309023",
    description: "A concise classic reference for clear, confident writing and thoughtful editing.",
    coverUrl: "https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=640&q=85",
    digitalUrl: "https://www.gutenberg.org/files/37134/37134-h/37134-h.htm",
    totalCopies: 8,
    availableCopies: 8,
    popularity: 70,
  },
];

try {
  await connectDatabase();
  for (const book of books) {
    await Book.updateOne({ isbn: book.isbn }, { $setOnInsert: book }, { upsert: true });
  }
  console.log(`Sample catalogue ready (${books.length} books checked).`);
} finally {
  await mongoose.disconnect();
}
