"use client";

import confetti from "canvas-confetti";
import { toast } from "sonner";

type Badge = { key: string; name: string; description: string };
const COLORS = ["#6D28D9", "#7C3AED", "#8B5CF6", "#C084FC", "#0891B2"];

/** Confetti + toast for newly unlocked badges (confetti is skipped for reduced motion). */
export function celebrateBadges(badges: Badge[] | undefined | null) {
  if (!badges?.length) return;
  confetti({ particleCount: 110, spread: 75, origin: { y: 0.4 }, colors: COLORS, disableForReducedMotion: true });
  for (const b of badges) toast.success(`Badge unlocked: ${b.name} 🏅`, { description: b.description, duration: 6000 });
}
