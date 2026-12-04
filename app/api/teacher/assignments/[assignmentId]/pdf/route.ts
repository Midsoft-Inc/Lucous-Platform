import { ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { requireAssignmentAccess } from "@/lib/course-access";
import { storage } from "@/lib/storage";
import { readForm, readUpload } from "@/lib/uploads";

/** Upload (or replace) the assignment's PDF worksheet. */
export const POST = route<{ assignmentId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const { assignment } = await requireAssignmentAccess(user, params.assignmentId);
  const file = await readUpload(await readForm(req), "file", { allowed: ["pdf"], maxBytes: 15 * 1024 * 1024, label: "PDF" });
  const key = `assignments/${String(assignment._id)}/worksheet-${Date.now().toString(36)}.pdf`;
  await storage.put(key, file.buffer, "private");
  const previous = assignment.pdfStorageKey;
  assignment.pdfStorageKey = key;
  assignment.pdfUrl = `/api/files/assignments/${String(assignment._id)}`;
  await assignment.save();
  if (previous && previous !== key) await storage.remove(previous).catch(() => undefined);
  return ok({ pdfUrl: assignment.pdfUrl, fileName: file.name });
});
