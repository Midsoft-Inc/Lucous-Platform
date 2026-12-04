"use client";

import { useCallback, useRef, useState } from "react";
import { Maximize, RotateCcw } from "lucide-react";
import { ACTIVITY_COMPONENTS } from "@/components/activities";
import { Activity3DView } from "@/components/activities3d";
import { getActivity } from "@/lib/activities";
import { getActivity3D } from "@/lib/activities3d";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/misc";
import { ScoreBar, useScoreSubmit, type ScoreResult } from "./game-player";

type Props = {
  lessonId: string;
  activityKey: string;
  initialBest: number | null;
  initialAttempts: number;
  onResult?: (result: ScoreResult) => void;
  onComplete?: () => void;
  /** Teacher preview: play without saving scores. */
  preview?: boolean;
};

/** Runs a built-in Lucous activity (React game or simulation) inside the course player. */
export function ActivityPlayer({ lessonId, activityKey, initialBest, initialAttempts, onResult, onComplete, preview }: Props) {
  const meta = getActivity(activityKey);
  const activity3d = getActivity3D(activityKey);
  const Component = meta && !activity3d ? ACTIVITY_COMPONENTS[meta.key] : null;
  const [reloadKey, setReloadKey] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const completedRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const { submit, best, attempts, saving } = useScoreSubmit(lessonId, initialBest, initialAttempts, onResult);

  const handleScore = useCallback(
    (score: number, maxScore: number) => {
      if (!preview) void submit(score, maxScore);
    },
    [preview, submit],
  );
  const handleComplete = useCallback(() => {
    if (preview || completedRef.current) return;
    completedRef.current = true;
    onCompleteRef.current?.();
  }, [preview]);

  if (!meta || (!Component && !activity3d)) return <EmptyState title="Activity unavailable" description="This activity could not be found. Ask your teacher to check the lesson." />;

  const fullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => undefined);
  };

  return (
    <div className="flex flex-col gap-3">
      <div ref={containerRef} className="relative [&:fullscreen]:flex [&:fullscreen]:items-center [&:fullscreen]:bg-bg [&:fullscreen]:p-6">
        {activity3d ? (
          <Activity3DView key={reloadKey} activity={activity3d} onScore={handleScore} onComplete={handleComplete} />
        ) : (
          Component && <Component key={reloadKey} onScore={handleScore} onComplete={handleComplete} />
        )}
        {saving && (
          <span className="absolute right-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs text-white" role="status">
            Saving score…
          </span>
        )}
      </div>
      {meta.kind === "game" && !preview ? (
        <ScoreBar best={best} attempts={attempts}>
          <Button variant="secondary" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
            <RotateCcw /> Restart
          </Button>
          <Button variant="secondary" size="sm" onClick={fullscreen}>
            <Maximize /> Full screen
          </Button>
        </ScoreBar>
      ) : (
        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
            <RotateCcw /> Restart
          </Button>
          <Button variant="secondary" size="sm" onClick={fullscreen}>
            <Maximize /> Full screen
          </Button>
        </div>
      )}
    </div>
  );
}
