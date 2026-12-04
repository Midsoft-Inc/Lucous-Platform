import { randomBytes } from "crypto";
import { ok, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { requireCourseAccess } from "@/lib/course-access";
import { storage } from "@/lib/storage";
import { readForm, readUpload } from "@/lib/uploads";

/** Upload a course thumbnail (PNG/JPEG/WebP, max 4 MB, ideally 16:10). */
export const POST = route<{ courseId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const course = await requireCourseAccess(user, params.courseId);
  const file = await readUpload(await readForm(req), "file", { allowed: ["png", "jpg", "webp"], maxBytes: 4 * 1024 * 1024, label: "image" });
  const stored = await storage.put(`thumbnails/${String(course._id)}-${randomBytes(4).toString("hex")}.${file.kind}`, file.buffer, "public");
  course.thumbnailUrl = stored.url ?? "";
  await course.save();
  return ok({ thumbnailUrl: course.thumbnailUrl });
});
