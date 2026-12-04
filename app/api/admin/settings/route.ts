import { z } from "zod";
import { ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { emailSchema } from "@/lib/validators";
import { Settings } from "@/models";

const Schema = z.object({
  contactEmail: emailSchema,
  contactPhone: z.string().trim().max(30),
  address: z.string().trim().max(300),
  termsText: z.string().max(50_000),
  privacyText: z.string().max(50_000),
  refundText: z.string().max(50_000),
  weakTopicThreshold: z.number().int().min(1).max(100),
  socials: z.object({
    instagram: z.union([z.string().url(), z.literal("")]),
    youtube: z.union([z.string().url(), z.literal("")]),
    linkedin: z.union([z.string().url(), z.literal("")]),
  }),
});

export const PUT = route(async (req) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  const body = await parseBody(req, Schema);
  await Settings.updateOne({ key: "global" }, { $set: body }, { upsert: true });
  await audit({ action: "settings.updated", actor: admin.id, actorRole: "ADMIN", meta: { weakTopicThreshold: body.weakTopicThreshold } });
  return ok({ saved: true });
});
