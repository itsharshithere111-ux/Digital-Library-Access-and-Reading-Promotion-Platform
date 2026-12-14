import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/db.js";

if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
  throw new Error("Set MONGODB_URI and JWT_SECRET in server/.env before starting the API.");
}

const port = Number(process.env.PORT || 5000);
await connectDatabase();
app.listen(port, () => console.log(`Smart Library API listening on http://localhost:${port}`));
