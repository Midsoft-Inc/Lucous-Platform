"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Maximize, RotateCcw, Trophy } from "lucide-react";
import { toast } from "@/lib/client/toast";
import { api, ClientApiError } from "@/lib/client/api";
import { celebrateBadges } from "@/lib/client/celebrate";
import type { LucousScoreMessage } from "@/lib/game";
import { cn } from "@/lib/utils";
import { GAME_PASS_PERCENT } from "@/lib/game";
import { Button } from "@/components/ui/button";

export type ScoreResult = {
  percent: number;
  best: number;
  newBest: boolean;
  xpGained: number;
  leveledUp: boolean;
  completed: boolean;
  courseProgress: number | null;
  badges: { key: string; name: string; description: string }[];
};

type Props = {
  lessonId: string;
  src: string;
  title: string;
  initialBest: number | null;
  initialAttempts: number;
  onResult?: (result: ScoreResult) => void;
  /** Simulations post { type: "LUCOUS_COMPLETE" } when the learner has explored enough. */
  onComplete?: () => void;
};

/**
 * Saves game scores for a lesson and tracks best/attempts. Shared by uploaded
 * HTML games and built-in activities.
 */
export function useScoreSubmit(lessonId: string, initialBest: number | null, initialAttempts: number, onResult?: (result: ScoreResult) => void) {
  const [best, setBest] = useState(initialBest);
  const [attempts, setAttempts] = useState(initialAttempts);
  const [saving, setSaving] = useState(false);
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  const submit = useCallback(
    async (score: number, maxScore: number) => {
      setSaving(true);
      try {
        const result = await api<ScoreResult>("/api/student/games/score", {
          method: "POST",
          json: { lessonId, score, maxScore },
        });
        setBest(result.best);
        setAttempts((a) => a + 1);
        toast.success(result.newBest ? `New best: ${result.percent}%` : `Score saved: ${result.percent}%`, {
          description: result.xpGained ? `+${result.xpGained} XP${result.leveledUp ? " · Level up!" : ""}` : "Beat your best to earn more XP.",
        });
        celebrateBadges(result.badges);
        onResultRef.current?.(result);
      } catch (err) {
        toast.error(err instanceof ClientApiError ? err.message : "Couldn't save your score.");
      } finally {
        setSaving(false);
      }
    },
    [lessonId],
  );
  return { submit, best, attempts, saving };
}

/** Best score and attempt count shown under a game. */
export function ScoreBar({ best, attempts, children }: { best: number | null; attempts: number; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-4 text-sm">
        <span className="inline-flex items-center gap-1.5">
          <Trophy className={cn("size-4", best != null ? "text-primary" : "text-muted")} aria-hidden />
          Best: <strong className="tabular-nums">{best != null ? `${best}%` : "—"}</strong>
        </span>
        <span className="text-muted">
          {attempts} attempt{attempts === 1 ? "" : "s"}
        </span>
        {(best == null || best < GAME_PASS_PERCENT) && <span className="hidden text-muted sm:inline">Score {GAME_PASS_PERCENT}% or more to complete</span>}
      </div>
      <div className="flex gap-2">{children}</div>
    </div>
  );
}

/** Validates the shape of a message posted by a game. */
function parseScoreMessage(data: unknown): LucousScoreMessage | null {
  if (!data || typeof data !== "object") return null;
  const d = data as Record<string, unknown>;
  if (d.type !== "LUCOUS_SCORE") return null;
  const score = Number(d.score);
  const maxScore = Number(d.maxScore);
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0 || score < 0 || score > maxScore) return null;
  return { type: "LUCOUS_SCORE", score, maxScore };
}

/**
 * Runs a teacher-uploaded HTML game in <iframe sandbox="allow-scripts"> (opaque
 * origin: no cookies, storage or access to this page). The game reports scores
 * with window.parent.postMessage({ type: "LUCOUS_SCORE", score, maxScore }, "*").
 */
export function GamePlayer({ lessonId, src, title, initialBest, initialAttempts, onResult, onComplete }: Props) {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const completedRef = useRef(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const lastSubmit = useRef(0);
  const { submit, best, attempts, saving } = useScoreSubmit(lessonId, initialBest, initialAttempts, onResult);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      // Only accept messages from this game's iframe. A sandboxed frame without
      // allow-same-origin always has the opaque origin "null".
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) return;
      if (event.origin !== "null") return;
      const data = event.data as { type?: unknown } | null;
      if (data && typeof data === "object" && data.type === "LUCOUS_COMPLETE") {
        if (!completedRef.current) {
          completedRef.current = true;
          onCompleteRef.current?.();
        }
        return;
      }
      const msg = parseScoreMessage(event.data);
      if (!msg) return;
      // Ignore bursts (some games post on every frame).
      const now = Date.now();
      if (now - lastSubmit.current < 3000) return;
      lastSubmit.current = now;
      void submit(msg.score, msg.maxScore);
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [submit]);

  const fullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el.requestFullscreen?.().catch(() => undefined);
  };

  return (
    <div className="flex flex-col gap-3">
      <div ref={containerRef} className="relative aspect-video w-full overflow-hidden rounded-2xl bg-[#0B0B0C] shadow-lift [&:fullscreen]:rounded-none">
        <iframe
          key={reloadKey}
          ref={iframeRef}
          src={src}
          title={title}
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
          allow="autoplay"
          className="size-full border-0 bg-white"
        />
        {saving && (
          <span className="absolute right-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs text-white" role="status">
            Saving score…
          </span>
        )}
      </div>
      <ScoreBar best={best} attempts={attempts}>
        <Button variant="secondary" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
          <RotateCcw /> Restart
        </Button>
        <Button variant="secondary" size="sm" onClick={fullscreen}>
          <Maximize /> Full screen
        </Button>
      </ScoreBar>
    </div>
  );
}
