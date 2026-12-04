import { createHmac, timingSafeEqual } from "crypto";
import { env } from "@/lib/env";

/**
 * Signed path tokens for sandboxed games. A sandboxed iframe has an opaque
 * origin, so its sub-requests (game.js, sprites…) carry no session cookie.
 * Instead the player URL embeds a short-lived token issued after an access
 * check: /games/play/<lessonId>/<token>/index.html — relative asset URLs keep it.
 */
const TTL_SECONDS = 4 * 60 * 60;

function sign(lessonId: string, userId: string, exp: number) {
  return createHmac("sha256", env.JWT_SECRET).update(`game:${lessonId}:${userId}:${exp}`).digest("hex").slice(0, 32);
}

export function createGameToken(lessonId: string, userId: string, now = Date.now()) {
  const exp = Math.floor(now / 1000) + TTL_SECONDS;
  return `${exp.toString(36)}.${userId}.${sign(lessonId, userId, exp)}`;
}

export function verifyGameToken(lessonId: string, token: string): { userId: string } | null {
  const [expRaw, userId, sig] = token.split(".");
  if (!expRaw || !userId || !sig || !/^[a-f\d]{24}$/i.test(userId) || !/^[a-f\d]{32}$/.test(sig)) return null;
  const exp = parseInt(expRaw, 36);
  if (!Number.isFinite(exp) || exp * 1000 < Date.now()) return null;
  const expected = Buffer.from(sign(lessonId, userId, exp));
  const got = Buffer.from(sig);
  return expected.length === got.length && timingSafeEqual(expected, got) ? { userId } : null;
}

export function gamePlayUrl(lessonId: string, userId: string, entry = "index.html") {
  return `/games/play/${lessonId}/${createGameToken(lessonId, userId)}/${entry}`;
}
