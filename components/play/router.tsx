"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { BrandLoader } from "@/components/ui/brand-loader";
import { getPlayItem, type PlayItem } from "@/lib/play/catalog";

/** `grade` is the student's class the activity was opened for. */
export type PlayProps = { item: PlayItem; creationId?: string; grade: number };

function Loading() {
  return <BrandLoader fullScreen label="Loading" />;
}

const load = (loader: () => Promise<ComponentType<PlayProps>>) => dynamic(loader, { ssr: false, loading: Loading });

/** Each Play Zone activity, code-split so the hub stays light. */
const ACTIVITIES: Record<string, ComponentType<PlayProps>> = {
  realms: load(() => import("./adventure/realms").then((m) => m.Realms)),
  island: load(() => import("./adventure/island").then((m) => m.SkyIsland)),
  racer: load(() => import("./adventure/racer").then((m) => m.CometRacer)),

  flashcards: load(() => import("./memory/flashcards").then((m) => m.Flashcards)),
  "memory-match": load(() => import("./memory/memory-match").then((m) => m.MemoryMatch)),
  "word-match": load(() => import("./memory/word-match").then((m) => m.WordMatch)),
  "quick-recall": load(() => import("./memory/quick-recall").then((m) => m.QuickRecall)),
  "memory-path": load(() => import("./memory/memory-path").then((m) => m.MemoryPath)),
  "deck-maker": load(() => import("./memory/deck-maker").then((m) => m.DeckMaker)),

  "lab-pendulum": load(() => import("./labs/pendulum").then((m) => m.PendulumLab)),
  "lab-projectile": load(() => import("./labs/projectile").then((m) => m.ProjectileLab)),
  "lab-circuit": load(() => import("./labs/circuit").then((m) => m.CircuitLab)),
  "lab-density": load(() => import("./labs/density").then((m) => m.DensityLab)),
  "lab-ph": load(() => import("./labs/ph").then((m) => m.PhLab)),
  "lab-plant": load(() => import("./labs/plant").then((m) => m.PlantLab)),
  "lab-heat": load(() => import("./labs/heat").then((m) => m.HeatLab)),

  "art-studio": load(() => import("./create/art-studio").then((m) => m.ArtStudio)),
  "comic-creator": load(() => import("./create/comic").then((m) => m.ComicCreator)),
  "story-writer": load(() => import("./create/story").then((m) => m.StoryWriter)),
  "mind-map": load(() => import("./create/mind-map").then((m) => m.MindMap)),
  "slide-maker": load(() => import("./create/slides").then((m) => m.SlideMaker)),
  "code-lab": load(() => import("./create/code-lab").then((m) => m.CodeLab)),
  "atom-builder": load(() => import("./create/atom").then((m) => m.AtomBuilder)),
};

export function PlayRouter({ itemKey, creationId, grade }: { itemKey: string; creationId?: string; grade: number }) {
  const item = getPlayItem(itemKey);
  const Component = item ? ACTIVITIES[item.key] : null;
  if (!item || !Component) return null;
  return <Component item={item} creationId={creationId} grade={grade} />;
}
