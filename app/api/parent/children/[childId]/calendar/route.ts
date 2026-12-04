import { z } from "zod";
import { Errors, ok, parseQuery, route } from "@/lib/api";
import { activeCourseIds } from "@/lib/access";
import { requireUser } from "@/lib/auth/session";
import { assertParentOf } from "@/lib/parent-invite";
import { getCalendarItems } from "@/lib/queries/calendar";
import { isObjectId } from "@/lib/validators";

export const dynamic = "force-dynamic";

const Query = z
  .object({ start: z.coerce.date(), end: z.coerce.date() })
  .refine((v) => v.end > v.start && v.end.getTime() - v.start.getTime() <= 100 * 86_400_000, { message: "Invalid date range" });

export const GET = route<{ childId: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["PARENT", "ADMIN"] });
  if (!isObjectId(params.childId)) throw Errors.notFound();
  assertParentOf(user, params.childId);
  const { start, end } = parseQuery(req, Query);
  const items = await getCalendarItems({ courseIds: await activeCourseIds(params.childId), start, end, studentId: params.childId });
  return ok({ items });
});
