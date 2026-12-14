import mongoose from "mongoose";

let connectionPromise;

export async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    throw new Error("Set MONGODB_URI before starting the API.");
  }
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGODB_URI)
      .then((connection) => {
        console.log("Connected to MongoDB");
        return connection;
      })
      .catch((error) => {
        connectionPromise = undefined;
        throw error;
      });
  }
  return connectionPromise;
}
