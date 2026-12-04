import { ok, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { createParentInvite } from "@/lib/parent-invite";
import { rateLimit } from "@/lib/rate-limit";

/** Generates a 7-day, single-use code the student shares with a parent. */
export const POST = route(async (req) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  await rateLimit({ key: `parent-invite:${user.id}`, limit: 10, windowSec: 60 * 60 });
  const invite = await createParentInvite(user.id);
  await audit({ action: "parent.invite_created", actor: user.id, actorRole: "STUDENT" });
  return ok(invite);
});
