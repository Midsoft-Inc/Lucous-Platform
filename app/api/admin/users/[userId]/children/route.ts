import { z } from "zod";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { isObjectId, learnerIdSchema } from "@/lib/validators";
import { User } from "@/models";

async function loadParent(userId: string) {
  if (!isObjectId(userId)) throw Errors.notFound("User not found");
  const parent = await User.findOne({ _id: userId, role: "PARENT" });
  if (!parent) throw Errors.notFound("Parent not found");
  return parent;
}

/** Link a child (by Learner ID) to a parent. */
export const POST = route<{ userId: string }>(async (req, { params }) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  const parent = await loadParent(params.userId);
  const { learnerId } = await parseBody(req, z.object({ learnerId: learnerIdSchema }));
  const child = await User.findOne({ learnerId, role: "STUDENT" }).select("_id name").lean();
  if (!child) throw Errors.notFound("No student has that Learner ID");
  await User.updateOne({ _id: parent._id }, { $addToSet: { parentOf: child._id } });
  await audit({ action: "parent.linked", actor: admin.id, actorRole: "ADMIN", entityType: "User", entityId: parent._id, meta: { child: String(child._id) } });
  return ok({ child: { id: String(child._id), name: child.name, learnerId } });
});

/** Unlink a child: DELETE ?childId=<id> */
export const DELETE = route<{ userId: string }>(async (req, { params }) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  const parent = await loadParent(params.userId);
  const childId = req.nextUrl.searchParams.get("childId") ?? "";
  if (!isObjectId(childId)) throw Errors.badRequest("Missing childId");
  await User.updateOne({ _id: parent._id }, { $pull: { parentOf: childId } });
  await audit({ action: "parent.unlinked", actor: admin.id, actorRole: "ADMIN", entityType: "User", entityId: parent._id, meta: { child: childId } });
  return ok({ removed: true });
});
