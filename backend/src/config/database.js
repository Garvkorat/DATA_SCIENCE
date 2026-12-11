import mongoose from "mongoose";
import { env } from "./env.js";
let connectionPromise = null;
export async function connectDatabase() {
 if (mongoose.connection.readyState === 1) return mongoose.connection;
 if (!connectionPromise) {
  mongoose.set("strictQuery", true);
  connectionPromise = mongoose.connect(env.mongoUri).then(conn => {
   console.log("MongoDB connected successfully.");
   return conn;
  }).catch(error => {
   connectionPromise = null;
   throw error;
  });
 }
 return connectionPromise;
}
export function getDatabaseStatus() { return mongoose.connection.readyState === 1 ? "connected" : "disconnected"; }
