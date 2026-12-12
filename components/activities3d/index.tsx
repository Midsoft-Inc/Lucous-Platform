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
  safari: dynamic(() => import("./sci-a").then((m) => m.Safari as unknown as Engine), { ssr: false, loading: Loading }),
  lifecheck: dynamic(() => import("./sci-a").then((m) => m.LifeCheck as unknown as Engine), { ssr: false, loading: Loading }),
  separation: dynamic(() => import("./sci-a").then((m) => m.Separation as unknown as Engine), { ssr: false, loading: Loading }),
  materials: dynamic(() => import("./sci-a").then((m) => m.Materials as unknown as Engine), { ssr: false, loading: Loading }),
  space: dynamic(() => import("./sci-b").then((m) => m.SpaceLab as unknown as Engine), { ssr: false, loading: Loading }),
  laser: dynamic(() => import("./sci-b").then((m) => m.LaserMaze as unknown as Engine), { ssr: false, loading: Loading }),
  forces: dynamic(() => import("./sci-b").then((m) => m.ForceLab as unknown as Engine), { ssr: false, loading: Loading }),
  curling: dynamic(() => import("./sci-b").then((m) => m.Curling as unknown as Engine), { ssr: false, loading: Loading }),
  plate: dynamic(() => import("./sci-c").then((m) => m.Plate as unknown as Engine), { ssr: false, loading: Loading }),
  rescue: dynamic(() => import("./sci-c").then((m) => m.Rescue as unknown as Engine), { ssr: false, loading: Loading }),
  garden: dynamic(() => import("./sci-c").then((m) => m.Garden as unknown as Engine), { ssr: false, loading: Loading }),
  animator: dynamic(() => import("./sci-c").then((m) => m.Animator as unknown as Engine), { ssr: false, loading: Loading }),
  numberline: dynamic(() => import("./maths-a").then((m) => m.NumberLine as unknown as Engine), { ssr: false, loading: Loading }),
  algebra: dynamic(() => import("./maths-a").then((m) => m.Algebra as unknown as Engine), { ssr: false, loading: Loading }),
  powers: dynamic(() => import("./maths-a").then((m) => m.Powers as unknown as Engine), { ssr: false, loading: Loading }),
  variation: dynamic(() => import("./maths-b").then((m) => m.Variation as unknown as Engine), { ssr: false, loading: Loading }),
  stats: dynamic(() => import("./maths-b").then((m) => m.Stats as unknown as Engine), { ssr: false, loading: Loading }),
  circle: dynamic(() => import("./maths-b").then((m) => m.CircleLab as unknown as Engine), { ssr: false, loading: Loading }),
  construct: dynamic(() => import("./maths-b").then((m) => m.Construct as unknown as Engine), { ssr: false, loading: Loading }),
  plantlab: dynamic(() => import("./sci-d").then((m) => m.PlantLab as unknown as Engine), { ssr: false, loading: Loading }),
  body: dynamic(() => import("./sci-d").then((m) => m.BodyLab as unknown as Engine), { ssr: false, loading: Loading }),
  cycle: dynamic(() => import("./sci-d").then((m) => m.WaterCycle as unknown as Engine), { ssr: false, loading: Loading }),
  heat: dynamic(() => import("./sci-d").then((m) => m.HeatLab as unknown as Engine), { ssr: false, loading: Loading }),
  cell: dynamic(() => import("./sci-e").then((m) => m.CellExplorer as unknown as Engine), { ssr: false, loading: Loading }),
  molecule: dynamic(() => import("./sci-e").then((m) => m.MoleculeBuilder as unknown as Engine), { ssr: false, loading: Loading }),
  magnet: dynamic(() => import("./sci-e").then((m) => m.MagnetLab as unknown as Engine), { ssr: false, loading: Loading }),
  geomlab: dynamic(() => import("./maths-c").then((m) => m.GeomLab as unknown as Engine), { ssr: false, loading: Loading }),
  quad: dynamic(() => import("./maths-c").then((m) => m.QuadGame as unknown as Engine), { ssr: false, loading: Loading }),
  money: dynamic(() => import("./maths-c").then((m) => m.MoneyGame as unknown as Engine), { ssr: false, loading: Loading }),
  solids: dynamic(() => import("./maths-c").then((m) => m.SolidsLab as unknown as Engine), { ssr: false, loading: Loading }),
  disease: dynamic(() => import("./sci-f").then((m) => m.DiseaseLab as unknown as Engine), { ssr: false, loading: Loading }),
  circuit: dynamic(() => import("./sci-f").then((m) => m.CircuitEngine as unknown as Engine), { ssr: false, loading: Loading }),
  atom: dynamic(() => import("./sci-f").then((m) => m.AtomBuilder as unknown as Engine), { ssr: false, loading: Loading }),
  ph: dynamic(() => import("./sci-f").then((m) => m.PhLab as unknown as Engine), { ssr: false, loading: Loading }),
  reaction: dynamic(() => import("./sci-g").then((m) => m.ReactionBalancer as unknown as Engine), { ssr: false, loading: Loading }),
  ecosystem: dynamic(() => import("./sci-g").then((m) => m.Ecosystem as unknown as Engine), { ssr: false, loading: Loading }),
  sound: dynamic(() => import("./sci-g").then((m) => m.SoundLab as unknown as Engine), { ssr: false, loading: Loading }),
  venn: dynamic(() => import("./maths-d").then((m) => m.VennGame as unknown as Engine), { ssr: false, loading: Loading }),
  grapher: dynamic(() => import("./maths-d").then((m) => m.Grapher as unknown as Engine), { ssr: false, loading: Loading }),
  trig: dynamic(() => import("./maths-d").then((m) => m.Trig as unknown as Engine), { ssr: false, loading: Loading }),
  energy: dynamic(() => import("./sci-h").then((m) => m.EnergyLab as unknown as Engine), { ssr: false, loading: Loading }),
  genetics: dynamic(() => import("./sci-h").then((m) => m.Genetics as unknown as Engine), { ssr: false, loading: Loading }),
  optics: dynamic(() => import("./sci-h").then((m) => m.Optics as unknown as Engine), { ssr: false, loading: Loading }),
  gravity: dynamic(() => import("./sci-i").then((m) => m.GravityLab as unknown as Engine), { ssr: false, loading: Loading }),
  periodic: dynamic(() => import("./sci-i").then((m) => m.PeriodicGame as unknown as Engine), { ssr: false, loading: Loading }),
  power: dynamic(() => import("./sci-i").then((m) => m.PowerGrid as unknown as Engine), { ssr: false, loading: Loading }),
  position: dynamic(() => import("./maths-k").then((m) => m.PositionPark as unknown as Engine), { ssr: false, loading: Loading }),
  rollslide: dynamic(() => import("./maths-k").then((m) => m.RollSlide as unknown as Engine), { ssr: false, loading: Loading }),
  shapematch: dynamic(() => import("./maths-k").then((m) => m.ShapeSorter as unknown as Engine), { ssr: false, loading: Loading }),
  tenframe: dynamic(() => import("./maths-k").then((m) => m.TenFrame as unknown as Engine), { ssr: false, loading: Loading }),
  feed: dynamic(() => import("./maths-k").then((m) => m.FeedGame as unknown as Engine), { ssr: false, loading: Loading }),
  bus: dynamic(() => import("./maths-k").then((m) => m.BusGame as unknown as Engine), { ssr: false, loading: Loading }),
  compare: dynamic(() => import("./maths-k").then((m) => m.CompareGame as unknown as Engine), { ssr: false, loading: Loading }),
  pattern: dynamic(() => import("./maths-k").then((m) => m.PatternGame as unknown as Engine), { ssr: false, loading: Loading }),
  coins: dynamic(() => import("./maths-k").then((m) => m.CoinShop as unknown as Engine), { ssr: false, loading: Loading }),
  ap: dynamic(() => import("./maths-e").then((m) => m.APEngine as unknown as Engine), { ssr: false, loading: Loading }),
  probability: dynamic(() => import("./maths-e").then((m) => m.ProbabilityEngine as unknown as Engine), { ssr: false, loading: Loading }),
  circlegame: dynamic(() => import("./maths-e").then((m) => m.CircleGame as unknown as Engine), { ssr: false, loading: Loading }),
  recast: dynamic(() => import("./maths-e").then((m) => m.RecastGame as unknown as Engine), { ssr: false, loading: Loading }),
};

/** Runs a built-in 3D activity. */
export function Activity3DView({ activity, onScore, onComplete }: { activity: Activity3D } & ActivityProps) {
  const Engine = ENGINES[activity.engine];
  return <Engine meta={activity} config={activity.config} onScore={onScore} onComplete={onComplete} />;
}
