import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, getClientIp, parseBody, route, type ApiResponse } from "@/lib/api";
import { audit } from "@/lib/audit";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { setSessionCookie, toSessionUser } from "@/lib/auth/session";
import { env } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";
import { User } from "@/models/User";

const Schema = z.object({
  username: z.string().trim().min(1, "Username is required").max(80),
  password: z.string().min(1, "Password is required").max(200),
});

/** Internal, never-emailed address for the console admin account (must be unique). */
function consoleEmail(username: string) {
  const slug = username.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "admin";
  return `console-${slug}@lucous.local`;
}

/** Constant-time string comparison (hash first so lengths never leak). */
function safeEqual(a: string, b: string) {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/**
 * Admin console sign-in with ADMIN_USERNAME / ADMIN_PASS from the environment.
 * On success it signs in as a dedicated ADMIN account (created on first use) and
 * issues the normal session cookie, so the whole /lms/admin portal works as-is.
 * Changing ADMIN_PASS signs out every existing console session.
 */
export const POST = route(async (req) => {
  const ip = getClientIp(req);
  await rateLimit({
    key: `console-login:ip:${ip}`,
    limit: 10,
    windowSec: 15 * 60,
    message: "Too many sign-in attempts. Please wait 15 minutes.",
  });

  const creds = env.CONSOLE_ADMIN;
  if (!creds) throw new ApiError(503, "The admin console is not configured. Set ADMIN_USERNAME and ADMIN_PASS.", "NOT_CONFIGURED");

  const body = await parseBody(req, Schema);
  const ok = safeEqual(body.username.trim().toLowerCase(), creds.username) && safeEqual(body.password, creds.password);
  if (!ok) {
    await audit({ action: "auth.console_login_failed", ip, meta: { username: body.username.slice(0, 80) } });
    throw new ApiError(401, "Invalid username or password.", "INVALID_CREDENTIALS");
  }

  let user = await User.findOne({ username: creds.username, role: "ADMIN" }).select("+passwordHash");
  if (!user) {
    user = await User.create({
      role: "ADMIN",
      name: "Console Admin",
      username: creds.username,
      email: consoleEmail(creds.username),
      passwordHash: await hashPassword(creds.password),
      isActive: true,
    });
    await audit({ action: "user.console_admin_created", actor: user._id, actorRole: "ADMIN", ip });
  } else if (!(await verifyPassword(creds.password, user.passwordHash))) {
    // ADMIN_PASS was changed: store the new hash and end older sessions.
    user.passwordHash = await hashPassword(creds.password);
    user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  }
  // Older builds stored "<username>@console.lucous.local"; tidy it up.
  if (user.email?.endsWith("@console.lucous.local")) user.email = consoleEmail(creds.username);
  user.isActive = true;
  user.mustChangePassword = false;
  user.lastLoginAt = new Date();
  await user.save();

  const sessionUser = toSessionUser(user.toObject());
  const res = NextResponse.json<ApiResponse<{ redirectTo: string }>>({ success: true, data: { redirectTo: "/lms/admin" }, error: null });
  await setSessionCookie(res, sessionUser);
  await audit({ action: "auth.console_login", actor: user._id, actorRole: "ADMIN", ip });
  return res;
});
