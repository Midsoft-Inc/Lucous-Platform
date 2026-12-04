import { z } from "zod";
import { getClientIp, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { issueOtp } from "@/lib/otp";
import { rateLimit } from "@/lib/rate-limit";
import { emailSchema } from "@/lib/validators";

const Schema = z.object({ email: emailSchema });

/** Sends an enrolment verification code (6 digits, 10-minute expiry, 60s resend cooldown). */
export const POST = route(async (req) => {
  const ip = getClientIp(req);
  await rateLimit({ key: `otp:ip:${ip}`, limit: 10, windowSec: 60 * 60 });
  const { email } = await parseBody(req, Schema);
  await rateLimit({
    key: `otp:enroll:${email}`,
    limit: 5,
    windowSec: 60 * 60,
    message: "Too many codes requested for this email. Please try again in an hour.",
  });

  const result = await issueOtp(email, "ENROLL");
  await audit({ action: "otp.sent", entityType: "Otp", entityId: email, ip, meta: { purpose: "ENROLL" } });
  return ok({ expiresAt: result.expiresAt, resendAfterSeconds: result.resendAfterSeconds });
});
