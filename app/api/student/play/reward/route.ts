import { z } from "zod";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { requireUser } from "@/lib/auth/session";
import { studentGrades } from "@/lib/play/access";
import { PLAY_DAILY_XP_CAP } from "@/lib/play/catalog";
import { resolvePlayKey } from "@/lib/play/registry";
import { rateLimit } from "@/lib/rate-limit";
import { PlayState } from "@/models";
import { awardXp, evaluateBadges, istDate, touchStreak } from "@/services/gamification";

const Schema = z
  .object({
    key: z.string().trim().min(1).max(80),
    score: z.number().finite().min(0).max(1_000_000),
    maxScore: z.number().finite().positive().max(1_000_000),
  })
  .refine((v) => v.score <= v.maxScore, { message: "Score can't exceed the maximum", path: ["score"] });

/**
 * Records a finished Play Zone round. XP scales with the score and is capped
 * per activity per day (the item's `xp`) and across the whole Play Zone per day.
 */
export const POST = route(async (req) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  const body = await parseBody(req, Schema);
  const item = resolvePlayKey(body.key);
  if (!item) throw Errors.notFound("Activity not found");
  if (!item.allowed(await studentGrades(user.id))) throw Errors.forbidden("This activity is for a class you're not enrolled in.");
  await rateLimit({ key: `play-reward:${user.id}`, limit: 60, windowSec: 10 * 60, message: "Lots of rounds! Take a short break." });

  const today = istDate();
  const percent = Math.min(100, Math.round((body.score / body.maxScore) * 1000) / 10);
  const state = await PlayState.findOneAndUpdate(
    { user: user.id, key: item.key },
    { $setOnInsert: { user: user.id, key: item.key } },
    { upsert: true, new: true },
  );
  const usedHere = state.xpDate === today ? state.xpToday : 0;
  const todayRows = await PlayState.find({ user: user.id, xpDate: today }).select("xpToday").lean();
  const usedAll = todayRows.reduce((sum, r) => sum + (r.xpToday ?? 0), 0);

  const earned = Math.round((item.xp * percent) / 100);
  const xpGained = Math.max(0, Math.min(earned, item.xp - usedHere, PLAY_DAILY_XP_CAP - usedAll));

  const previousBest = state.best ?? 0;
  await PlayState.updateOne(
    { _id: state._id },
    {
      $set: { best: Math.max(previousBest, percent), xpDate: today, xpToday: usedHere + xpGained },
      $inc: { plays: 1, xpTotal: xpGained },
    },
  );

  const xp = xpGained > 0 ? await awardXp(user.id, xpGained) : (await touchStreak(user.id), null);
  const badges = await evaluateBadges(user.id);
  return ok({
    percent,
    best: Math.max(previousBest, percent),
    newBest: percent > previousBest,
    xpGained,
    capped: earned > xpGained,
    leveledUp: Boolean(xp?.leveledUp),
    badges,
  });
});
