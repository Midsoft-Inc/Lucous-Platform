"use client";

import { useCallback, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { ACTIVITY_COMPONENTS } from "@/components/activities";
import { Activity3DView } from "@/components/activities3d";
import { getActivity } from "@/lib/activities";
import { getActivity3D } from "@/lib/activities3d";
import type { PlayItem } from "@/lib/play/catalog";
import { ACT_PREFIX, subjectOfActivity } from "@/lib/play/classes";
import { PlayFrame, useReward } from "./kit";

/** Runs a built-in course game or simulation inside the Play Zone, with Play Zone XP. */
export function ActivityRunner({ activityKey }: { activityKey: string }) {
  const meta = getActivity(activityKey);
  const activity3d = getActivity3D(activityKey);
  const Component = meta && !activity3d ? ACTIVITY_COMPONENTS[meta.key] : null;
  const { reward } = useReward(ACT_PREFIX + activityKey);
  const [run, setRun] = useState(0);
  const completed = useRef(false);

  const onScore = useCallback((score: number, max: number) => void reward(score, max), [reward]);
  const onComplete = useCallback(() => {
    if (completed.current) return;
    completed.current = true;
    void reward(1, 1);
  }, [reward]);

  if (!meta) return null;
  const subject = subjectOfActivity(meta.key);
  const item: PlayItem = {
    key: ACT_PREFIX + meta.key,
    section: meta.kind === "game" ? "adventure" : "lab",
    title: meta.title,
    blurb: meta.blurb,
    tags: meta.topics,
    from: subject.from,
    to: subject.to,
    glyph: meta.kind === "game" ? "bolt" : "flask",
    xp: meta.kind === "game" ? 15 : 10,
  };

  return (
    <PlayFrame
      item={item}
      dark={false}
      actions={
        <button type="button" onClick={() => setRun((r) => r + 1)} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold hover:bg-surface-2">
          <RotateCcw className="size-4" /> <span className="hidden sm:inline">Restart</span>
        </button>
      }
    >
      <div className="mx-auto w-full max-w-6xl flex-1 p-3 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full px-2.5 py-1 text-white" style={{ background: `linear-gradient(135deg, ${subject.from}, ${subject.to})` }}>
            {subject.label}
          </span>
          <span className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">{meta.kind === "game" ? "Game" : "Simulation"}</span>
          {meta.topics.slice(0, 3).map((t) => (
            <span key={t} className="rounded-full bg-surface-2 px-2.5 py-1 text-muted">
              {t}
            </span>
          ))}
        </div>
        {activity3d ? (
          <Activity3DView key={run} activity={activity3d} onScore={onScore} onComplete={onComplete} />
        ) : (
          Component && <Component key={run} onScore={onScore} onComplete={onComplete} />
        )}
      </div>
    </PlayFrame>
  );
}
