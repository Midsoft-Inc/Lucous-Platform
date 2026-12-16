/**
 * Resolves any Play Zone key (a Play Zone item or a built-in course activity,
 * "act:<key>") to its XP and the classes allowed to play it.
 */
import { getActivity } from "@/lib/activities";
import { getPlayItem } from "./catalog";
import { ACT_PREFIX, gradeOfActivity, itemSuitsGrade } from "./classes";

export type PlayTarget = { key: string; xp: number; allowed: (grades: number[]) => boolean };

/** XP a full score pays per day for course activities in the Play Zone. */
const ACT_XP = { game: 15, simulation: 10 } as const;

export function resolvePlayKey(key: string): PlayTarget | null {
  if (key.startsWith(ACT_PREFIX)) {
    const meta = getActivity(key.slice(ACT_PREFIX.length));
    if (!meta) return null;
    const grade = gradeOfActivity(meta.key);
    return { key: ACT_PREFIX + meta.key, xp: ACT_XP[meta.kind], allowed: (grades) => grades.includes(grade) };
  }
  const item = getPlayItem(key);
  if (!item) return null;
  return { key: item.key, xp: item.xp, allowed: (grades) => grades.some((g) => itemSuitsGrade(item.key, g)) };
}
