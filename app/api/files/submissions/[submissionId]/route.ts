import { Errors, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { fileResponse } from "@/lib/file-response";
import { storage } from "@/lib/storage";
import { isObjectId } from "@/lib/validators";
import { Course, Submission } from "@/models";

/** Submission file: its author, the author's linked parents, the course teacher and admins. */
export const GET = route<{ submissionId: string }>(async (req, { params }) => {
  const user = await requireUser(req);
  if (!isObjectId(params.submissionId)) throw Errors.notFound();
  const sub = await Submission.findById(params.submissionId).select("user course fileStorageKey fileName mimeType").lean();
  if (!sub?.fileStorageKey) throw Errors.notFound("File not found");

  const owner = String(sub.user);
  const allowed =
    user.role === "ADMIN" ||
    (user.role === "STUDENT" && user.id === owner) ||
    (user.role === "PARENT" && user.parentOf.includes(owner)) ||
    (user.role === "TEACHER" && Boolean(await Course.exists({ _id: sub.course, teacher: user.id })));
  if (!allowed) throw Errors.forbidden();

  const data = await storage.get(sub.fileStorageKey, "private");
  if (!data) throw Errors.notFound("File not found");
  const inline = req.nextUrl.searchParams.get("inline") === "1";
  return fileResponse(data, { contentType: sub.mimeType, fileName: sub.fileName || "submission", inline });
});
