"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { ActivityKey } from "@/lib/activities";
import type { ActivityProps } from "./kit";

function Loading() {
  return <div className="flex min-h-[460px] w-full animate-pulse items-center justify-center rounded-3xl bg-primary-soft/60 text-sm text-muted">Loading activity…</div>;
}

/** Built-in activity components, code-split per chapter. */
export const ACTIVITY_COMPONENTS: Record<ActivityKey, ComponentType<ActivityProps>> = {
  "position-playground": dynamic(() => import("./chapter-1").then((m) => m.PositionPlayground), { ssr: false, loading: Loading }),
  "village-detective": dynamic(() => import("./chapter-1").then((m) => m.VillageDetective), { ssr: false, loading: Loading }),
  "roll-or-slide": dynamic(() => import("./chapter-2").then((m) => m.RollOrSlide), { ssr: false, loading: Loading }),
  "shape-sorter": dynamic(() => import("./chapter-2").then((m) => m.ShapeSorter), { ssr: false, loading: Loading }),
  "ten-frame": dynamic(() => import("./chapter-3").then((m) => m.TenFrame), { ssr: false, loading: Loading }),
  "count-and-catch": dynamic(() => import("./chapter-3").then((m) => m.CountAndCatch), { ssr: false, loading: Loading }),
  "number-line-hop": dynamic(() => import("./chapter-4").then((m) => m.NumberLineHop), { ssr: false, loading: Loading }),
  "balloon-pop": dynamic(() => import("./chapter-4").then((m) => m.BalloonPop), { ssr: false, loading: Loading }),
  "tens-and-ones": dynamic(() => import("./chapter-5").then((m) => m.TensAndOnes), { ssr: false, loading: Loading }),
  "number-train": dynamic(() => import("./chapter-5").then((m) => m.NumberTrain), { ssr: false, loading: Loading }),
  "pictograph-maker": dynamic(() => import("./chapter-6").then((m) => m.PictographMaker), { ssr: false, loading: Loading }),
  "order-rocket": dynamic(() => import("./chapter-6").then((m) => m.OrderRocket), { ssr: false, loading: Loading }),
  "hundred-chart": dynamic(() => import("./chapter-7").then((m) => m.HundredChart), { ssr: false, loading: Loading }),
  "pattern-party": dynamic(() => import("./chapter-7").then((m) => m.PatternParty), { ssr: false, loading: Loading }),
  "clock-and-coins": dynamic(() => import("./chapter-8").then((m) => m.ClockAndCoins), { ssr: false, loading: Loading }),
  "mini-market": dynamic(() => import("./chapter-8").then((m) => m.MiniMarket), { ssr: false, loading: Loading }),
};
