import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import multer from "multer";

export const uploadDirectory = join(dirname(fileURLToPath(import.meta.url)), "../../uploads");
mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDirectory,
  filename: (req, file, callback) => callback(null, `${randomUUID()}.pdf`),
});

export const uploadPdf = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (file.mimetype !== "application/pdf" || !file.originalname.toLowerCase().endsWith(".pdf")) {
      const error = new Error("Choose a PDF file to upload.");
      error.statusCode = 400;
      return callback(error);
    }
    callback(null, true);
  },
});
