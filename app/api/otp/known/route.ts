import { z } from "zod";
import { getClientIp, ok, parseBody, route } from "@/lib/api";
import { issueTrustedVerification } from "@/lib/otp";
import { rateLimit } from "@/lib/rate-limit";
import { emailSchema } from "@/lib/validators";
import { User } from "@/models/User";

const Schema = z.object({ email: emailSchema });

/**
 * Enrolment shortcut: if the email already belongs to an active student account
 * (its email was verified when the account was created), return a checkout
 * verification token straight away so the learner isn't asked for a code again.
 * Otherwise `verified: false` and the normal email-code step runs.
 */
export const POST = route(async (req) => {
  const ip = getClientIp(req);
  await rateLimit({ key: `otp-known:ip:${ip}`, limit: 20, windowSec: 15 * 60 });
  const { email } = await parseBody(req, Schema);
  const student = await User.exists({ email, role: "STUDENT", isActive: true });
  if (!student) return ok({ verified: false as const });
  const { verificationToken, expiresAt } = await issueTrustedVerification(email, "ENROLL");
  return ok({ verified: true as const, verificationToken, expiresAt });
});
