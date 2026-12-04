import { Errors, ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { requireSubmissionAccess } from "@/lib/course-access";
import { GradeSchema } from "@/lib/schemas/course";
import { Assignment } from "@/models";
import { awardXp, evaluateBadges } from "@/services/gamification";

/** Enter or update marks and feedback. XP is awarded to the student on the first grading only. */
export const PATCH = route<{ submissionId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const submission = await requireSubmissionAccess(user, params.submissionId);
  const body = await parseBody(req, GradeSchema);
  const assignment = await Assignment.findById(submission.assignment).select("maxMarks").lean();
  if (!assignment) throw Errors.notFound("Assignment not found");
  if (body.marks > assignment.maxMarks) throw Errors.badRequest(`Marks can't exceed ${assignment.maxMarks}`);

  const firstGrade = submission.status !== "GRADED";
  submission.marks = body.marks;
  submission.feedback = body.feedback;
  submission.status = "GRADED";
  submission.gradedAt = new Date();
  submission.set("gradedBy", user.id);
  await submission.save();

  if (firstGrade) await awardXp(submission.user, Math.round((30 * body.marks) / assignment.maxMarks));
  await evaluateBadges(submission.user);
  await audit({
    action: "submission.graded",
    actor: user.id,
    actorRole: user.role,
    entityType: "Submission",
    entityId: submission._id,
    meta: { marks: body.marks, maxMarks: assignment.maxMarks },
  });
  return ok({ id: String(submission._id), marks: submission.marks, feedback: submission.feedback, gradedAt: submission.gradedAt });
});
