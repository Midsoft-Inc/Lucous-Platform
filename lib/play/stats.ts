/** Live Play Zone numbers for the marketing site (computed from the catalogues). */
import { BUILTIN_DECKS } from "@/components/play/memory/decks";
import { ACTIVITIES } from "@/lib/activities";
import { PLAY_ITEMS } from "./catalog";
import { gradeOfActivity, itemSuitsGrade, MAX_GRADE, MIN_GRADE } from "./classes";

export function playZoneStats() {
  const perClass = Array.from({ length: MAX_GRADE - MIN_GRADE + 1 }, (_, i) => {
    const grade = MIN_GRADE + i;
    const acts = ACTIVITIES.filter((a) => gradeOfActivity(a.key) === grade);
    const items = PLAY_ITEMS.filter((p) => itemSuitsGrade(p.key, grade));
    return { grade, total: acts.length + items.length, games: acts.filter((a) => a.kind === "game").length + 3 };
  });
  return {
    totalClasswise: perClass.reduce((n, c) => n + c.total, 0),
    courseActivities: ACTIVITIES.length,
    games: ACTIVITIES.filter((a) => a.kind === "game").length + PLAY_ITEMS.filter((i) => i.section === "adventure").length,
    simulations: ACTIVITIES.filter((a) => a.kind === "simulation").length,
    labs: PLAY_ITEMS.filter((i) => i.section === "lab").length,
    decks: BUILTIN_DECKS.length,
    creative: PLAY_ITEMS.filter((i) => i.section === "create").length,
    memory: PLAY_ITEMS.filter((i) => i.section === "memory").length,
    perClass,
  };
}
