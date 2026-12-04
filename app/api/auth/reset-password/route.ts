import { z } from "zod";
import { ApiError, getClientIp, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { hashPassword } from "@/lib/auth/password";
import { sendEmail } from "@/lib/email/mailer";
import { passwordChangedEmail } from "@/lib/email/templates";
import { consumeVerificationToken, verifyOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/rate-limit";
import { emailSchema, otpCodeSchema, passwordSchema } from "@/lib/validators";
import { User } from "@/models/User";

const Schema = z
  .object({
    email: emailSchema,
    code: otpCodeSchema,
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: "Passwords don't match", path: ["confirmPassword"] });

export const POST = route(async (req) => {
  const ip = getClientIp(req);
  await rateLimit({ key: `reset:ip:${ip}`, limit: 20, windowSec: 15 * 60 });
  const body = await parseBody(req, Schema);

  const { verificationToken } = await verifyOtp(body.email, "RESET_PASSWORD", body.code);
  await consumeVerificationToken(body.email, "RESET_PASSWORD", verificationToken);

  const user = await User.findOne({ email: body.email, isActive: true }).select("+passwordHash");
  if (!user) throw new ApiError(400, "This account can't be reset. Please contact support.", "RESET_FAILED");

  user.passwordHash = await hashPassword(body.newPassword);
  user.mustChangePassword = false;
  user.sessionVersion = (user.sessionVersion ?? 0) + 1;
  await user.save();

  await audit({ action: "auth.password_reset", actor: user._id, actorRole: user.role, ip });
  await sendEmail({ to: body.email, ...passwordChangedEmail(user.name) });

  return ok({ message: "Password updated. You can sign in with your new password.", redirectTo: "/lms/login" });
});
