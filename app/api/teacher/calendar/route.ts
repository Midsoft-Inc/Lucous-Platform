import { z } from "zod";
import { ok, parseQuery, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { managedCourseIds } from "@/lib/course-access";
import { getCalendarItems } from "@/lib/queries/calendar";

export const dynamic = "force-dynamic";

const Query = z
  .object({ start: z.coerce.date(), end: z.coerce.date() })
  .refine((v) => v.end > v.start && v.end.getTime() - v.start.getTime() <= 100 * 86_400_000, { message: "Invalid date range" });

export const GET = route(async (req) => {
  const user = await requireUser(req, { roles: ["TEACHER", "ADMIN"] });
  const { start, end } = parseQuery(req, Query);
  return ok({ items: await getCalendarItems({ courseIds: await managedCourseIds(user), start, end }) });
});
