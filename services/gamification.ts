import type { Types } from "mongoose";
import { levelFromXp } from "@/lib/levels";
import { Enrollment, GameScore, LessonProgress, Submission, User } from "@/models";

type Id = string | Types.ObjectId;

/** Today's date in India as YYYY-MM-DD. */
export function istDate(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(d);
}

function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/**
 * Records learning activity for today: extends the streak if the learner was
 * active yesterday, keeps it if already counted today, otherwise restarts at 1.
 */
export async function touchStreak(userId: Id) {
  const user = await User.findById(userId).select("streak");
  if (!user) return null;
  const today = istDate();
  const last = user.streak?.lastActiveDate ?? "";
  if (last === today) return user.streak;

  const current = last && daysBetween(last, today) === 1 ? (user.streak?.current ?? 0) + 1 : 1;
  user.streak = {
    current,
    longest: Math.max(current, user.streak?.longest ?? 0),
    lastActiveDate: today,
  };
  user.lastActiveAt = new Date();
  await user.save();
  return user.streak;
}

/** Adds XP atomically and keeps the stored level in sync. Returns the new totals. */
export async function awardXp(userId: Id, amount: number) {
  const xp = Math.max(0, Math.round(amount));
  const updated = await User.findByIdAndUpdate(
    userId,
    { $inc: { xp }, $set: { lastActiveAt: new Date() } },
    { new: true, projection: { xp: 1, level: 1 } },
  );
  if (!updated) return null;
  const { level } = levelFromXp(updated.xp);
  const leveledUp = level > (updated.level ?? 1);
  if (level !== updated.level) await User.updateOne({ _id: userId }, { $set: { level } });
  await touchStreak(userId);
  return { xp: updated.xp, level, gained: xp, leveledUp };
}

// ── Badges ────────────────────────────────────────────────────────────
export type BadgeDef = { key: string; name: string; description: string };

export const BADGES: BadgeDef[] = [
  { key: "first_steps", name: "First steps", description: "Complete your first lesson" },
  { key: "steady_learner", name: "Steady learner", description: "Complete 10 lessons" },
  { key: "on_a_roll", name: "On a roll", description: "Reach a 3-day streak" },
  { key: "on_fire", name: "On fire", description: "Reach a 7-day streak" },
  { key: "sharpshooter", name: "Sharpshooter", description: "Score 100% in a game" },
  { key: "homework_hero", name: "Homework hero", description: "Submit your first assignment" },
  { key: "top_marks", name: "Top marks", description: "Score 90% or more on an assignment" },
  { key: "rising_star", name: "Rising star", description: "Reach level 5" },
  { key: "scholar", name: "Scholar", description: "Complete a whole course" },
];

/**
 * Checks every badge rule and awards the ones newly earned. Each award is an
 * atomic conditional $push, so concurrent calls can't award a badge twice.
 */
export async function evaluateBadges(userId: Id): Promise<BadgeDef[]> {
  const user = await User.findById(userId).select("badges streak level role").lean();
  if (!user || user.role !== "STUDENT") return [];
  const have = new Set((user.badges ?? []).map((b) => b.key));
  const missing = BADGES.filter((b) => !have.has(b.key));
  if (!missing.length) return [];

  const [lessons, perfect, submissions, graded, completedCourse] = await Promise.all([
    LessonProgress.countDocuments({ user: userId, completed: true }),
    GameScore.exists({ user: userId, percent: { $gte: 100 } }),
    Submission.exists({ user: userId }),
    Submission.find({ user: userId, status: "GRADED" }).select("marks assignment").populate<{ assignment: { maxMarks: number } }>("assignment", "maxMarks").lean(),
    Enrollment.exists({ user: userId, completedAt: { $exists: true } }),
  ]);
  const streak = Math.max(user.streak?.current ?? 0, user.streak?.longest ?? 0);
  const topMarks = graded.some((g) => g.assignment && (g.marks ?? 0) / g.assignment.maxMarks >= 0.9);

  const earned: Record<string, boolean> = {
    first_steps: lessons >= 1,
    steady_learner: lessons >= 10,
    on_a_roll: streak >= 3,
    on_fire: streak >= 7,
    sharpshooter: Boolean(perfect),
    homework_hero: Boolean(submissions),
    top_marks: topMarks,
    rising_star: (user.level ?? 1) >= 5,
    scholar: Boolean(completedCourse),
  };

  const awarded: BadgeDef[] = [];
  for (const badge of missing) {
    if (!earned[badge.key]) continue;
    const res = await User.updateOne(
      { _id: userId, "badges.key": { $ne: badge.key } },
      { $push: { badges: { key: badge.key, name: badge.name, description: badge.description, awardedAt: new Date() } } },
    );
    if (res.modifiedCount) awarded.push(badge);
  }
  return awarded;
}
