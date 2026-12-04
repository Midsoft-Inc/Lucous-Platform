import { z } from "zod";
import { getClientIp, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { redeemParentInvite } from "@/lib/parent-invite";
import { rateLimit } from "@/lib/rate-limit";

const Schema = z.object({ code: z.string().trim().min(8).max(12) });

/** A signed-in parent links another child using the child's invite code. */
export const POST = route(async (req) => {
  const user = await requireUser(req, { roles: ["PARENT"] });
  await rateLimit({ key: `parent-link:${user.id}`, limit: 10, windowSec: 60 * 60 });
  const { code } = await parseBody(req, Schema);
  const child = await redeemParentInvite(code, user.id);
  await audit({ action: "parent.linked", actor: user.id, actorRole: "PARENT", entityType: "User", entityId: child._id, ip: getClientIp(req) });
  return ok({ child: { id: String(child._id), name: child.name } });
});
