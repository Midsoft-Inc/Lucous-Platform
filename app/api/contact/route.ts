import { z } from "zod";
import { ApiError, getClientIp, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { sendEmail } from "@/lib/email/mailer";
import { contactEmail } from "@/lib/email/templates";
import { rateLimit } from "@/lib/rate-limit";
import { emailSchema, personNameSchema } from "@/lib/validators";
import { getSettings } from "@/models";

const Schema = z.object({
  name: personNameSchema,
  email: emailSchema,
  phone: z.string().trim().max(20).optional().default(""),
  message: z.string().trim().min(10, "Please write a little more").max(4000),
  // Honeypot: real users never fill this hidden field.
  website: z.string().max(0).optional().default(""),
});

export const POST = route(async (req) => {
  const ip = getClientIp(req);
  await rateLimit({ key: `contact:ip:${ip}`, limit: 5, windowSec: 60 * 60 });
  const body = await parseBody(req, Schema);

  const settings = await getSettings();
  const sent = await sendEmail({ to: settings!.contactEmail, replyTo: body.email, ...contactEmail(body) });
  if (!sent) throw new ApiError(502, "We couldn't send your message. Please email us directly.", "EMAIL_FAILED");
  await audit({ action: "contact.submitted", ip, meta: { email: body.email } });
  return ok({ message: "Thanks! We'll get back to you within one working day." });
});
