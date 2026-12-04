import { z } from "zod";
import { ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser, toSessionUser } from "@/lib/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { indianPhoneSchema, personNameSchema } from "@/lib/validators";
import { User } from "@/models";

const Schema = z
  .object({ name: personNameSchema.optional(), phone: indianPhoneSchema.optional() })
  .refine((v) => v.name !== undefined || v.phone !== undefined, { message: "Nothing to update" });

/** Update your own profile. Email, role and Learner ID can only be changed by an admin. */
export const PATCH = route(async (req) => {
  const session = await requireUser(req);
  await rateLimit({ key: `account:${session.id}`, limit: 20, windowSec: 15 * 60 });
  const body = await parseBody(req, Schema);

  const user = await User.findByIdAndUpdate(
    session.id,
    { $set: { ...(body.name ? { name: body.name } : {}), ...(body.phone ? { phone: body.phone } : {}) } },
    { new: true },
  ).lean();
  await audit({ action: "account.updated", actor: session.id, actorRole: session.role, meta: { fields: Object.keys(body) } });
  return ok({ user: user ? toSessionUser(user) : session });
});
