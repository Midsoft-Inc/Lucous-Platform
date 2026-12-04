import mongoose from "mongoose";
import { env } from "@/lib/env";

/**
 * Cached Mongoose connection for serverless runtimes. The promise is kept on
 * globalThis so hot reloads and warm lambda invocations reuse one connection.
 */
type MongooseCache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

const globalForMongoose = globalThis as unknown as { __lucousMongoose?: MongooseCache };
const cache: MongooseCache = globalForMongoose.__lucousMongoose ?? { conn: null, promise: null };
globalForMongoose.__lucousMongoose = cache;

mongoose.set("strictQuery", true);

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(env.MONGODB_URI, {
        bufferCommands: false,
        maxPoolSize: 10,
        // Keep a couple of connections open so requests don't pay a new TLS handshake.
        minPoolSize: 2,
        serverSelectionTimeoutMS: 10_000,
      })
      .catch((err) => {
        cache.promise = null;
        throw err;
      });
  }

  cache.conn = await cache.promise;
  return cache.conn;
}
