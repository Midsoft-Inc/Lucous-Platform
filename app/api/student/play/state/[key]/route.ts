import { z } from "zod";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { studentGrades } from "@/lib/play/access";
import { resolvePlayKey } from "@/lib/play/registry";
import { rateLimit } from "@/lib/rate-limit";
import { PlayState } from "@/models";

export const dynamic = "force-dynamic";

/** Save data is a small JSON object; keep it well under the 16 MB document limit. */
const MAX_SAVE_BYTES = 200_000;

async function itemFor(userId: string, key: string) {
  const item = resolvePlayKey(decodeURIComponent(key));
  if (!item) throw Errors.notFound("Activity not found");
  if (!item.allowed(await studentGrades(userId))) throw Errors.forbidden("This activity is for a class you're not enrolled in.");
  return item;
}

export const GET = route<{ key: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  const item = await itemFor(user.id, params.key);
  const state = await PlayState.findOne({ user: user.id, key: item.key }).select("data best plays").lean();
  return ok({ data: (state?.data as Record<string, unknown> | undefined) ?? null, best: state?.best ?? 0, plays: state?.plays ?? 0 });
});

const Schema = z.object({ data: z.record(z.unknown()) });

export const PUT = route<{ key: string }>(async (req, { params }) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  const item = await itemFor(user.id, params.key);
  await rateLimit({ key: `play-save:${user.id}`, limit: 240, windowSec: 10 * 60 });
  const body = await parseBody(req, Schema);
  if (JSON.stringify(body.data).length > MAX_SAVE_BYTES) throw Errors.badRequest("Save data is too large");
  await PlayState.updateOne({ user: user.id, key: item.key }, { $set: { data: body.data } }, { upsert: true });
  return ok({ saved: true });
});
