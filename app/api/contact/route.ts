import { z } from "zod";
import { getClientIp, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { sendEmail } from "@/lib/email/mailer";
import { contactEmail } from "@/lib/email/templates";
import { rateLimit } from "@/lib/rate-limit";
import { emailSchema, personNameSchema } from "@/lib/validators";
import { getSettings, Inquiry } from "@/models";

const text = (max: number) => z.string().trim().max(max).optional().default("");
const phone = z
  .string({ required_error: "Phone number is required" })
  .trim()
  .regex(/^\+?[\d\s-]{7,20}$/, "Enter a valid phone number");

const base = {
  name: personNameSchema,
  email: emailSchema,
  // Honeypot: real users never fill this hidden field.
  website: z.string().max(0).optional().default(""),
};

const Schema = z.preprocess(
  // Older clients posted contact messages without a kind.
  (v) =>
    v && typeof v === "object" && !("kind" in v)
      ? { ...v, kind: "contact" }
      : v,
  z.discriminatedUnion("kind", [
    z.object({
      ...base,
      kind: z.literal("contact"),
      phone: text(20),
      message: z
        .string()
        .trim()
        .min(10, "Please write a little more")
        .max(4000),
    }),
    z.object({
      ...base,
      kind: z.literal("demo"),
      phone,
      organisation: z
        .string()
        .trim()
        .min(2, "Please enter your school's name")
        .max(200),
      role: text(80),
      city: text(80),
      size: text(80),
      message: text(2000),
    }),
    z.object({
      ...base,
      kind: z.literal("partner"),
      phone,
      organisation: z
        .string()
        .trim()
        .min(2, "Please enter your organisation's name")
        .max(200),
      partnerType: text(80),
      city: text(80),
      message: text(2000),
    }),
  ]),
);

const TITLES = {
  contact: "Contact message",
  demo: "School demo request",
  partner: "Partnership enquiry",
} as const;
const REPLIES = {
  contact: "Thanks! We'll get back to you within one working day.",
  demo: "Thanks! Our schools team will call you within one working day.",
  partner:
    "Thanks! Our partnerships team will be in touch within two working days.",
} as const;

/** Public form responses (contact, school demo, partnership). Stored for the admin console, then emailed to the team. */
export const POST = route(async (req) => {
  const ip = getClientIp(req);
  await rateLimit({ key: `contact:ip:${ip}`, limit: 5, windowSec: 60 * 60 });
  const body = await parseBody(req, Schema);

  await connectDB();
  const doc = await Inquiry.create({ ...body, ip });

  const details = [
    TITLES[body.kind],
    "organisation" in body ? `Organisation: ${body.organisation}` : "",
    "role" in body && body.role ? `Role: ${body.role}` : "",
    "partnerType" in body && body.partnerType
      ? `Partnership: ${body.partnerType}`
      : "",
    "city" in body && body.city ? `City: ${body.city}` : "",
    "size" in body && body.size ? `School size: ${body.size}` : "",
    "",
    body.message || "No message.",
  ].filter((l, i, a) => l !== "" || (i > 0 && a[i - 1] !== ""));

  // The response is already saved, so a mail failure must not lose it or fail the request.
  const settings = await getSettings();
  await sendEmail({
    to: settings!.contactEmail,
    replyTo: body.email,
    ...contactEmail({
      name: body.name,
      email: body.email,
      phone: body.phone,
      message: details.join("\n"),
    }),
  }).catch(() => false);
  await audit({
    action: `inquiry.${body.kind}`,
    ip,
    entityType: "Inquiry",
    entityId: doc._id,
    meta: { email: body.email },
  });
  return ok({ message: REPLIES[body.kind] });
});
