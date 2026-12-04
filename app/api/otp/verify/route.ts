import { z } from "zod";
import { getClientIp, ok, parseBody, route } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";
import { verifyOtp } from "@/lib/otp";
import { emailSchema, otpCodeSchema } from "@/lib/validators";

const Schema = z.object({ email: emailSchema, code: otpCodeSchema });

/** Verifies an enrolment code and returns a short-lived verification token for checkout. */
export const POST = route(async (req) => {
  const ip = getClientIp(req);
  await rateLimit({ key: `otp-verify:ip:${ip}`, limit: 30, windowSec: 15 * 60 });
  const { email, code } = await parseBody(req, Schema);
  const { verificationToken, expiresAt } = await verifyOtp(email, "ENROLL", code);
  return ok({ verificationToken, expiresAt });
});
