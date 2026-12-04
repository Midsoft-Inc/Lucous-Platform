import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, getClientIp, parseBody, route, type ApiResponse } from "@/lib/api";
import { audit } from "@/lib/audit";
import { dummyHash, verifyPassword } from "@/lib/auth/password";
import { ROLE_HOME } from "@/lib/auth/jwt";
import { setSessionCookie, toSessionUser, type SessionUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { emailSchema, learnerIdSchema, usernameSchema } from "@/lib/validators";
import { User } from "@/models/User";

const LoginSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("standard"),
    email: emailSchema,
    password: z.string().min(1, "Password is required").max(128),
  }),
  z.object({
    mode: z.literal("parent"),
    username: usernameSchema,
    password: z.string().min(1, "Password is required").max(128),
    learnerId: learnerIdSchema,
  }),
]);

const INVALID = "Invalid credentials. Please check your details and try again.";

export const POST = route(async (req) => {
  const ip = getClientIp(req);
  await rateLimit({ key: `login:ip:${ip}`, limit: 20, windowSec: 15 * 60 });

  const body = await parseBody(req, LoginSchema);
  const identifier = body.mode === "standard" ? body.email : body.username;
  await rateLimit({
    key: `login:id:${identifier}`,
    limit: 8,
    windowSec: 15 * 60,
    message: "Too many sign-in attempts for this account. Please wait 15 minutes.",
  });

  const user =
    body.mode === "standard"
      ? await User.findOne({ email: body.email, role: { $in: ["ADMIN", "TEACHER", "STUDENT"] } }).select("+passwordHash")
      : await User.findOne({ username: body.username, role: "PARENT" }).select("+passwordHash");

  const passwordOk = await verifyPassword(body.password, user?.passwordHash ?? (await dummyHash()));
  if (!user || !passwordOk) {
    await audit({ action: "auth.login_failed", ip, meta: { identifier, mode: body.mode } });
    throw new ApiError(401, INVALID, "INVALID_CREDENTIALS");
  }

  if (!user.isActive) {
    throw new ApiError(403, "This account has been deactivated. Please contact support.", "ACCOUNT_INACTIVE");
  }

  if (body.mode === "parent") {
    const child = await User.findOne({
      learnerId: body.learnerId,
      role: "STUDENT",
      _id: { $in: user.parentOf },
    })
      .select("_id")
      .lean();
    if (!child) {
      await audit({ action: "auth.login_failed", actor: user._id, ip, meta: { reason: "learner_id_mismatch" } });
      throw new ApiError(401, INVALID, "INVALID_CREDENTIALS");
    }
  }

  user.lastLoginAt = new Date();
  await user.save();

  const sessionUser = toSessionUser(user.toObject());
  const redirectTo = sessionUser.mustChangePassword ? "/lms/change-password" : ROLE_HOME[sessionUser.role];

  const res = NextResponse.json<ApiResponse<{ user: SessionUser; redirectTo: string }>>({
    success: true,
    data: { user: sessionUser, redirectTo },
    error: null,
  });
  await setSessionCookie(res, sessionUser);
  await audit({ action: "auth.login", actor: user._id, actorRole: user.role, ip });
  return res;
});
