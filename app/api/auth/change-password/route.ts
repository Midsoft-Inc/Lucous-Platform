import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, getClientIp, parseBody, route, type ApiResponse } from "@/lib/api";
import { audit } from "@/lib/audit";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { ROLE_HOME } from "@/lib/auth/jwt";
import { requireUser, setSessionCookie, toSessionUser } from "@/lib/auth/session";
import { sendEmail } from "@/lib/email/mailer";
import { passwordChangedEmail } from "@/lib/email/templates";
import { rateLimit } from "@/lib/rate-limit";
import { passwordSchema } from "@/lib/validators";
import { User } from "@/models/User";

const ChangePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(128),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    message: "New password must be different from the current one",
    path: ["newPassword"],
  });

export const POST = route(async (req) => {
  const session = await requireUser(req, { allowPendingPasswordChange: true });
  await rateLimit({ key: `change-password:${session.id}`, limit: 10, windowSec: 15 * 60 });
  const body = await parseBody(req, ChangePasswordSchema);

  const user = await User.findById(session.id).select("+passwordHash");
  if (!user) throw new ApiError(401, "Please sign in again", "UNAUTHORIZED");

  if (!(await verifyPassword(body.currentPassword, user.passwordHash))) {
    throw new ApiError(400, "Current password is incorrect", "INVALID_PASSWORD");
  }

  user.passwordHash = await hashPassword(body.newPassword);
  user.mustChangePassword = false;
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  await user.save();

  const sessionUser = toSessionUser(user.toObject());
  const res = NextResponse.json<ApiResponse<{ redirectTo: string }>>({
    success: true,
    data: { redirectTo: ROLE_HOME[sessionUser.role] },
    error: null,
  });
  // Re-issue the cookie with the new session version; all other sessions become invalid.
  await setSessionCookie(res, sessionUser);
  await audit({ action: "auth.password_changed", actor: user._id, actorRole: user.role, ip: getClientIp(req) });
  if (user.email) await sendEmail({ to: user.email, ...passwordChangedEmail(user.name) });
  return res;
});
