import { z } from "zod";
import { ok, parseQuery, route } from "@/lib/api";
import { activeCourseIds } from "@/lib/access";
import { requireUser } from "@/lib/auth/session";
import { getCalendarItems } from "@/lib/queries/calendar";

const MAX_RANGE_MS = 100 * 24 * 60 * 60 * 1000;

const Query = z
  .object({ start: z.coerce.date(), end: z.coerce.date() })
  .refine((v) => v.end > v.start && v.end.getTime() - v.start.getTime() <= MAX_RANGE_MS, { message: "Invalid date range" });

export const dynamic = "force-dynamic";

export const GET = route(async (req) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  const { start, end } = parseQuery(req, Query);
  const courseIds = await activeCourseIds(user.id);
  const items = await getCalendarItems({ courseIds, start, end, studentId: user.id });
  return ok({ items });
});
