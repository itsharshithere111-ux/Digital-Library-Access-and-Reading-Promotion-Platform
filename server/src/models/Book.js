import mongoose from "mongoose";

const bookSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 180 },
    author: { type: String, required: true, trim: true, maxlength: 140 },
    isbn: { type: String, trim: true, maxlength: 30, default: "" },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 1200, default: "" },
    coverUrl: { type: String, trim: true, default: "" },
    totalCopies: { type: Number, min: 0, required: true, default: 1 },
    availableCopies: { type: Number, min: 0, required: true, default: 1 },
    digitalUrl: { type: String, trim: true, default: "" },
    digitalFileName: { type: String, default: "" },
    digitalOriginalName: { type: String, default: "" },
    popularity: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true },
);

bookSchema.index({ title: "text", author: "text", isbn: "text", category: "text" });

export default mongoose.model("Book", bookSchema);
