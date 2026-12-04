import { ok, parseBody, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { requireEventAccess } from "@/lib/course-access";
import { EventSchema } from "@/lib/schemas/course";

export const PATCH = route<{ eventId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const event = await requireEventAccess(user, params.eventId);
  const body = await parseBody(req, EventSchema);
  event.set({ ...body, end: body.end ?? undefined });
  await event.save();
  return ok({ id: String(event._id) });
});

export const DELETE = route<{ eventId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const event = await requireEventAccess(user, params.eventId);
  await event.deleteOne();
  return ok({ deleted: true });
});
