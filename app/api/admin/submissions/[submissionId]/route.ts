import { Errors, ok, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { storage } from "@/lib/storage";
import { isObjectId } from "@/lib/validators";
import { Submission } from "@/models";

export const DELETE = route<{ submissionId: string }>(async (req, { params }) => {
  const admin = await requireUser(req, { roles: ["ADMIN"] });
  if (!isObjectId(params.submissionId)) throw Errors.notFound("Submission not found");
  const sub = await Submission.findById(params.submissionId);
  if (!sub) throw Errors.notFound("Submission not found");
  if (sub.fileStorageKey) await storage.remove(sub.fileStorageKey).catch(() => undefined);
  await sub.deleteOne();
  await audit({ action: "submission.deleted", actor: admin.id, actorRole: "ADMIN", entityType: "Submission", entityId: sub._id });
  return ok({ deleted: true });
});
