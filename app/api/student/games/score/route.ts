import { z } from "zod";
import { Errors, ok, parseBody, route } from "@/lib/api";
import { assertEnrolled } from "@/lib/access";
import { audit } from "@/lib/audit";
import { requireUser } from "@/lib/auth/session";
import { GAME_PASS_PERCENT } from "@/lib/game";
import { rateLimit } from "@/lib/rate-limit";
import { objectIdSchema } from "@/lib/validators";
import { GameScore, Lesson } from "@/models";
import { awardXp, evaluateBadges, touchStreak } from "@/services/gamification";
import { completeLesson, touchLastLesson } from "@/services/progress";

const Schema = z
  .object({
    lessonId: objectIdSchema,
    score: z.number().finite().min(0).max(1_000_000),
    maxScore: z.number().finite().positive().max(1_000_000),
  })
  .refine((v) => v.score <= v.maxScore, { message: "Score can't exceed the maximum", path: ["score"] });

export const POST = route(async (req) => {
  const user = await requireUser(req, { roles: ["STUDENT"] });
  const body = await parseBody(req, Schema);
  await rateLimit({
    key: `game-score:${user.id}:${body.lessonId}`,
    limit: 30,
    windowSec: 10 * 60,
    message: "You've submitted a lot of scores for this game. Take a short break!",
  });

  const lesson = await Lesson.findById(body.lessonId).select("course type topics xpReward").lean();
  if (!lesson || (lesson.type !== "game" && lesson.type !== "simulation")) throw Errors.notFound("Game not found");
  await assertEnrolled(user.id, lesson.course);

  const percent = Math.round((body.score / body.maxScore) * 1000) / 10;
  const previous = await GameScore.findOne({ user: user.id, lesson: lesson._id }).sort({ percent: -1 }).select("percent").lean();
  const previousBest = previous?.percent ?? 0;

  // XP scales with score but is only paid for improvement over the previous best,
  // so replaying can't farm XP.
  const xpReward = lesson.xpReward ?? 10;
  const xpFor = (p: number) => Math.round((xpReward * 2 * p) / 100);
  const xpGained = Math.max(0, xpFor(percent) - xpFor(previousBest));

  await GameScore.create({
    user: user.id,
    course: lesson.course,
    lesson: lesson._id,
    score: body.score,
    maxScore: body.maxScore,
    percent,
    topics: lesson.topics ?? [],
    xpAwarded: xpGained,
  });

  const xp = xpGained > 0 ? await awardXp(user.id, xpGained) : (await touchStreak(user.id), null);
  await touchLastLesson(user.id, lesson.course, lesson._id);
  const completion = percent >= GAME_PASS_PERCENT ? await completeLesson(user.id, lesson) : null;
  await audit({ action: "game.score", actor: user.id, actorRole: "STUDENT", entityType: "Lesson", entityId: lesson._id, meta: { percent } });

  const badges = await evaluateBadges(user.id);
  return ok({
    badges,
    percent,
    best: Math.max(previousBest, percent),
    newBest: percent > previousBest,
    xpGained: xpGained + (completion?.xp?.gained ?? 0),
    leveledUp: Boolean(xp?.leveledUp || completion?.xp?.leveledUp),
    completed: Boolean(completion),
    courseProgress: completion?.course.percent ?? null,
  });
});
