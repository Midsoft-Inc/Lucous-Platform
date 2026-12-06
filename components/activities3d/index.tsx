"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import type { Activity3D } from "@/lib/activities3d/types";
import type { ActivityProps } from "@/components/activities/kit";

function Loading() {
  return (
    <div className="flex min-h-[460px] w-full animate-pulse items-center justify-center rounded-3xl bg-primary-soft/60 text-sm text-muted">Loading 3D activity…</div>
  );
}

type EngineProps = { meta: Activity3D; config: Activity3D["config"] } & ActivityProps;
type Engine = ComponentType<EngineProps>;

/** 3D engines, code-split so three.js loads only when an activity opens. */
const ENGINES: Record<Activity3D["engine"], Engine> = {
  runner: dynamic(() => import("./games-a").then((m) => m.Runner as unknown as Engine), { ssr: false, loading: Loading }),
  catch: dynamic(() => import("./games-a").then((m) => m.Catch as unknown as Engine), { ssr: false, loading: Loading }),
  shooter: dynamic(() => import("./games-a").then((m) => m.Shooter as unknown as Engine), { ssr: false, loading: Loading }),
  sorter: dynamic(() => import("./games-b").then((m) => m.Sorter as unknown as Engine), { ssr: false, loading: Loading }),
  stacker: dynamic(() => import("./games-b").then((m) => m.Stacker as unknown as Engine), { ssr: false, loading: Loading }),
  quest: dynamic(() => import("./games-b").then((m) => m.Quest as unknown as Engine), { ssr: false, loading: Loading }),
  letters: dynamic(() => import("./sims-a").then((m) => m.Letters as unknown as Engine), { ssr: false, loading: Loading }),
  machine: dynamic(() => import("./sims-a").then((m) => m.Machine as unknown as Engine), { ssr: false, loading: Loading }),
  prepositions: dynamic(() => import("./sims-a").then((m) => m.Prepositions as unknown as Engine), { ssr: false, loading: Loading }),
  explore: dynamic(() => import("./sims-a").then((m) => m.Explore as unknown as Engine), { ssr: false, loading: Loading }),
  shapes: dynamic(() => import("./sims-b").then((m) => m.Shapes as unknown as Engine), { ssr: false, loading: Loading }),
  blocks: dynamic(() => import("./sims-b").then((m) => m.Blocks as unknown as Engine), { ssr: false, loading: Loading }),
  hopper: dynamic(() => import("./sims-b").then((m) => m.Hopper as unknown as Engine), { ssr: false, loading: Loading }),
  arrays: dynamic(() => import("./sims-b").then((m) => m.Arrays as unknown as Engine), { ssr: false, loading: Loading }),
  fractions: dynamic(() => import("./sims-b").then((m) => m.Fractions as unknown as Engine), { ssr: false, loading: Loading }),
  measure: dynamic(() => import("./sims-c").then((m) => m.Measure as unknown as Engine), { ssr: false, loading: Loading }),
  clock: dynamic(() => import("./sims-c").then((m) => m.ClockLab as unknown as Engine), { ssr: false, loading: Loading }),
  symmetry: dynamic(() => import("./sims-c").then((m) => m.Symmetry as unknown as Engine), { ssr: false, loading: Loading }),
  graph: dynamic(() => import("./sims-c").then((m) => m.Graph as unknown as Engine), { ssr: false, loading: Loading }),
  area: dynamic(() => import("./sims-c").then((m) => m.AreaBuilder as unknown as Engine), { ssr: false, loading: Loading }),
  magic: dynamic(() => import("./games-c").then((m) => m.MagicSquare as unknown as Engine), { ssr: false, loading: Loading }),
  angles: dynamic(() => import("./games-c").then((m) => m.AngleLauncher as unknown as Engine), { ssr: false, loading: Loading }),
  tiles: dynamic(() => import("./games-c").then((m) => m.TileFit as unknown as Engine), { ssr: false, loading: Loading }),
  balance: dynamic(() => import("./games-c").then((m) => m.BalanceEquations as unknown as Engine), { ssr: false, loading: Loading }),
  ladder: dynamic(() => import("./games-c").then((m) => m.LadderGame as unknown as Engine), { ssr: false, loading: Loading }),
  interest: dynamic(() => import("./games-c").then((m) => m.InterestVault as unknown as Engine), { ssr: false, loading: Loading }),
  ratio: dynamic(() => import("./sims-d").then((m) => m.RatioMixer as unknown as Engine), { ssr: false, loading: Loading }),
  triangle: dynamic(() => import("./sims-d").then((m) => m.TriangleLab as unknown as Engine), { ssr: false, loading: Loading }),
  shop: dynamic(() => import("./sims-d").then((m) => m.ShopStall as unknown as Engine), { ssr: false, loading: Loading }),
};

/** Runs a built-in 3D activity. */
export function Activity3DView({ activity, onScore, onComplete }: { activity: Activity3D } & ActivityProps) {
  const Engine = ENGINES[activity.engine];
  return <Engine meta={activity} config={activity.config} onScore={onScore} onComplete={onComplete} />;
}
