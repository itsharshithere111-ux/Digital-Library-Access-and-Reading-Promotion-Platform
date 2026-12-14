import app from "../server/src/app.js";
import { connectDatabase } from "../server/src/config/db.js";

export const config = {
  maxDuration: 30,
};

export default async function handler(req, res) {
  if (!process.env.JWT_SECRET) {
    throw new Error("Set JWT_SECRET in the Vercel project environment variables.");
  }
  await connectDatabase();
  return app(req, res);
}
