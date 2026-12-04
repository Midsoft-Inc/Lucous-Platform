/** Level curve shared by the server (XP awards) and the UI (XP bar, level ring). */

/** XP needed to go from `level` to `level + 1`. */
export function xpForLevel(level: number) {
  return 100 + (level - 1) * 50;
}

/** Derive level and progress within the current level from total XP. */
export function levelFromXp(totalXp: number) {
  let level = 1;
  let remaining = Math.max(0, Math.floor(totalXp));
  while (remaining >= xpForLevel(level)) {
    remaining -= xpForLevel(level);
    level += 1;
  }
  return { level, intoLevel: remaining, needed: xpForLevel(level) };
}
