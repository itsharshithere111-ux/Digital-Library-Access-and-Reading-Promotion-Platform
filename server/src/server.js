import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { connectDatabase } from "./config/db.js";
import { uploadDirectory } from "./middleware/uploadPdf.js";
import authRoutes from "./routes/auth.js";
import bookRoutes from "./routes/books.js";
import loanRoutes from "./routes/loans.js";
import adminRoutes from "./routes/admin.js";

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
  throw new Error("Set MONGODB_URI and JWT_SECRET in server/.env before starting the API.");
}

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(uploadDirectory, {
  dotfiles: "deny",
  index: false,
  fallthrough: false,
  setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
}));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false }));
app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", authRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/loans", loanRoutes);
app.use("/api/admin", adminRoutes);
app.use((req, res) => res.status(404).json({ message: "Endpoint not found." }));
app.use((error, req, res, next) => {
  console.error(error);
  if (error.statusCode || error.status) {
    const status = error.statusCode || error.status;
    if (status >= 400 && status < 500) return res.status(status).json({ message: error.message });
  }
  if (error.name === "ValidationError") return res.status(400).json({ message: error.message });
  if (error.name === "CastError") return res.status(400).json({ message: "Invalid record ID." });
  res.status(500).json({ message: "An unexpected server error occurred." });
});

const port = Number(process.env.PORT || 5000);
await connectDatabase();
app.listen(port, () => console.log(`Smart Library API listening on http://localhost:${port}`));
