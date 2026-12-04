import { randomBytes } from "crypto";
import { ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { storage } from "@/lib/storage";
import { readForm, readUpload } from "@/lib/uploads";
import { User } from "@/models";

const MAX_BYTES = 2 * 1024 * 1024;

/** Upload a profile photo (PNG, JPEG or WebP, max 2 MB). */
export const POST = route(async (req) => {
  const session = await requireUser(req);
  await rateLimit({ key: `avatar:${session.id}`, limit: 10, windowSec: 60 * 60 });

  const form = await readForm(req);
  const file = await readUpload(form, "file", { allowed: ["png", "jpg", "webp"], maxBytes: MAX_BYTES, label: "photo" });
  const stored = await storage.put(`avatars/${session.id}-${randomBytes(4).toString("hex")}.${file.kind}`, file.buffer, "public");

  await User.updateOne({ _id: session.id }, { $set: { avatarUrl: stored.url ?? "" } });
  return ok({ avatarUrl: stored.url });
});

/** Remove the profile photo. */
export const DELETE = route(async (req) => {
  const session = await requireUser(req);
  await User.updateOne({ _id: session.id }, { $set: { avatarUrl: "" } });
  return ok({ avatarUrl: "" });
});
