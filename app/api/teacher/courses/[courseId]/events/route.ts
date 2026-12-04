import { ok, parseBody, route } from "@/lib/api";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { requireCourseAccess } from "@/lib/course-access";
import { EventSchema } from "@/lib/schemas/course";
import { CalendarEvent } from "@/models";

/** Create a calendar event visible to the course's students (and their parents). */
export const POST = route<{ courseId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const course = await requireCourseAccess(user, params.courseId);
  const body = await parseBody(req, EventSchema);
  const event = await CalendarEvent.create({ ...body, end: body.end ?? undefined, course: course._id, createdBy: user.id });
  await audit({ action: "event.created", actor: user.id, actorRole: user.role, entityType: "CalendarEvent", entityId: event._id });
  return ok({ id: String(event._id) }, { status: 201 });
});
