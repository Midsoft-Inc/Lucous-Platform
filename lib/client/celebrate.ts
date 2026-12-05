"use client";

import confetti from "canvas-confetti";
import { toast } from "@/lib/client/toast";

type Badge = { key: string; name: string; description: string };
const COLORS = ["#EA580C", "#F97316", "#F59E0B", "#16A34A", "#22C55E"];

/** Confetti + toast for newly unlocked badges (confetti is skipped for reduced motion). */
export function celebrateBadges(badges: Badge[] | undefined | null) {
  if (!badges?.length) return;
  confetti({ particleCount: 110, spread: 75, origin: { y: 0.4 }, colors: COLORS, disableForReducedMotion: true });
  for (const b of badges) toast.success(`Badge unlocked: ${b.name}`, { description: b.description, duration: 6000 });
}
