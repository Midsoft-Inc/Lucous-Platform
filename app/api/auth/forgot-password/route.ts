import { z } from "zod";
import { ApiError, getClientIp, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { issueOtp, OTP_RESEND_COOLDOWN_MS } from "@/lib/otp";
import { rateLimit } from "@/lib/rate-limit";
import { emailSchema } from "@/lib/validators";
import { User } from "@/models/User";

const Schema = z.object({ email: emailSchema });

/**
 * Sends a password-reset OTP. Always responds the same way whether or not the
 * account exists, so the endpoint can't be used to discover registered emails.
 */
export const POST = route(async (req) => {
  const ip = getClientIp(req);
  await rateLimit({ key: `otp:ip:${ip}`, limit: 10, windowSec: 60 * 60 });
  const { email } = await parseBody(req, Schema);
  await rateLimit({ key: `otp:reset:${email}`, limit: 5, windowSec: 60 * 60 });

  const user = await User.findOne({ email, isActive: true }).select("_id role").lean();
  if (user) {
    try {
      await issueOtp(email, "RESET_PASSWORD");
      await audit({ action: "auth.reset_requested", actor: user._id, actorRole: user.role, ip });
    } catch (err) {
      // Surface cooldown errors (they reveal nothing new), hide everything else.
      if (err instanceof ApiError && err.status === 429) throw err;
      console.error("[lucous:forgot-password]", err);
    }
  }

  return ok({
    message: "If an account exists for this email, a 6-digit code is on its way.",
    resendAfterSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
  });
});
