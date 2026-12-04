import { RateLimit } from "@/models/RateLimit";
import { Errors } from "@/lib/api";

type Options = {
  /** Unique bucket key, e.g. `login:ip:1.2.3.4`. */
  key: string;
  /** Max requests per window. */
  limit: number;
  /** Window length in seconds. */
  windowSec: number;
  message?: string;
};

/**
 * Fixed-window rate limiter backed by MongoDB, so limits hold across
 * serverless instances. Throws a 429 ApiError once the limit is exceeded.
 */
export async function rateLimit({ key, limit, windowSec, message }: Options) {
  const now = Date.now();
  const windowStart = Math.floor(now / (windowSec * 1000)) * windowSec * 1000;
  const id = `${key}:${windowStart}`;
  const expiresAt = new Date(windowStart + windowSec * 1000);

  let count: number;
  try {
    const doc = await RateLimit.findOneAndUpdate(
      { _id: id },
      { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
      { upsert: true, new: true, lean: true },
    );
    count = doc!.count;
  } catch (err) {
    // Concurrent upserts can race on the same _id; the retry hits the existing doc.
    if ((err as { code?: number }).code !== 11000) throw err;
    const doc = await RateLimit.findOneAndUpdate({ _id: id }, { $inc: { count: 1 } }, { new: true, lean: true });
    count = doc?.count ?? 1;
  }

  if (count > limit) {
    const retryAfter = Math.max(1, Math.ceil((expiresAt.getTime() - now) / 1000));
    throw Errors.tooMany(message, retryAfter);
  }
  return { remaining: limit - count };
}
