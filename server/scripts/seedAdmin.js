import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDatabase } from "../src/config/db.js";
import User from "../src/models/User.js";

dotenv.config({ path: new URL("../.env", import.meta.url) });

const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  throw new Error("Set ADMIN_NAME, ADMIN_EMAIL, and an ADMIN_PASSWORD of at least 12 characters in server/.env.");
}

try {
  await connectDatabase();
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  await User.findOneAndUpdate(
    { email: ADMIN_EMAIL.toLowerCase() },
    { $set: { name: ADMIN_NAME, email: ADMIN_EMAIL.toLowerCase(), passwordHash, role: "admin", active: true } },
    { upsert: true, new: true, runValidators: true },
  );
  console.log(`Administrator account ready for ${ADMIN_EMAIL.toLowerCase()}.`);
} finally {
  await mongoose.disconnect();
}
