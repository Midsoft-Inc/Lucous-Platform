import { Errors, route } from "@/lib/api";
import { canViewCourseContent } from "@/lib/access";
import { requireUser } from "@/lib/auth/session";
import { fileResponse } from "@/lib/file-response";
import { storage } from "@/lib/storage";
import { isObjectId } from "@/lib/validators";
import { Assignment, Enrollment } from "@/models";

/** Assignment PDF: enrolled students, linked parents, the course teacher and admins. */
export const GET = route<{ assignmentId: string }>(async (req, { params }) => {
  const user = await requireUser(req);
  if (!isObjectId(params.assignmentId)) throw Errors.notFound();
  const assignment = await Assignment.findById(params.assignmentId).select("course title pdfStorageKey").lean();
  if (!assignment?.pdfStorageKey) throw Errors.notFound("This assignment has no PDF");

  const allowed =
    user.role === "PARENT"
      ? Boolean(await Enrollment.exists({ user: { $in: user.parentOf }, course: assignment.course, status: "ACTIVE" }))
      : await canViewCourseContent(user, assignment.course);
  if (!allowed) throw Errors.forbidden();

  const data = await storage.get(assignment.pdfStorageKey, "private");
  if (!data) throw Errors.notFound("File not found");
  const inline = req.nextUrl.searchParams.get("inline") === "1";
  return fileResponse(data, { contentType: "application/pdf", fileName: `${assignment.title}.pdf`, inline });
});
