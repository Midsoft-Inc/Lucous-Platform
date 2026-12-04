import { randomBytes } from "crypto";
import { z } from "zod";
import { ApiError, Errors, ok, route } from "@/lib/api";
import { assertEnrolled } from "@/lib/access";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { getStudentAssignments } from "@/lib/queries/student";
import { rateLimit } from "@/lib/rate-limit";
import { storage } from "@/lib/storage";
import { readForm, readUpload } from "@/lib/uploads";
import { isObjectId } from "@/lib/validators";
import { Assignment, Lesson, Submission } from "@/models";
import { evaluateBadges } from "@/services/gamification";
import { completeLesson } from "@/services/progress";

const MAX_BYTES = 10 * 1024 * 1024;
const NoteSchema = z.string().trim().max(2000).optional().default("");

/** Upload a submission (PDF or image). Each upload is a new attempt; history is kept. */
export const POST = route<{ assignmentId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  if (!isObjectId(params.assignmentId)) throw Errors.notFound("Assignment not found");
  await rateLimit({ key: `submission:${user.id}`, limit: 20, windowSec: 60 * 60 });

  const assignment = await Assignment.findById(params.assignmentId).lean();
  if (!assignment) throw Errors.notFound("Assignment not found");
  await assertEnrolled(user.id, assignment.course);

  const latest = await Submission.findOne({ assignment: assignment._id, user: user.id }).sort({ attempt: -1 }).lean();
  if (latest?.status === "GRADED") {
    throw new ApiError(409, "This assignment has already been graded, so it can't be resubmitted.", "ALREADY_GRADED");
  }

  const form = await readForm(req);
  const file = await readUpload(form, "file", { allowed: ["pdf", "png", "jpg", "webp"], maxBytes: MAX_BYTES, label: "submission" });
  const note = NoteSchema.parse(form.get("note") ?? "");

  const attempt = (latest?.attempt ?? 0) + 1;
  const key = `submissions/${user.id}/${String(assignment._id)}/${attempt}-${randomBytes(6).toString("hex")}.${file.kind}`;
  await storage.put(key, file.buffer, "private");

  const submittedAt = new Date();
  const submission = await Submission.create({
    assignment: assignment._id,
    user: user.id,
    course: assignment.course,
    attempt,
    fileUrl: `/api/files/submissions/pending`,
    fileStorageKey: key,
    fileName: file.name,
    mimeType: file.mime,
    note,
    submittedAt,
    isLate: submittedAt > assignment.dueDate,
  });
  submission.fileUrl = `/api/files/submissions/${String(submission._id)}`;
  await submission.save();

  if (assignment.lesson) {
    const lesson = await Lesson.findById(assignment.lesson).select("course xpReward").lean();
    if (lesson) await completeLesson(user.id, lesson);
  }
  await audit({
    action: "assignment.submitted",
    actor: user.id,
    actorRole: "STUDENT",
    entityType: "Submission",
    entityId: submission._id,
    meta: { assignment: String(assignment._id), attempt, isLate: submission.isLate },
  });

  const [view] = await getStudentAssignments(user.id, { assignmentId: String(assignment._id) });
  const badges = await evaluateBadges(user.id);
  return ok({ assignment: view, badges });
});
