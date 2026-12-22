"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Star, X, type LucideIcon } from "lucide-react";
import { ACTIVITY_GAME_ROUNDS, type ActivityMeta } from "@/lib/activities";
import { burst, GameIcon, HowToPlay, Intro, PRAISE, pick, ResultScreen, SpeakButton, Stage, type ActivityProps } from "@/components/activities/kit";
import { cn } from "@/lib/utils";
import { shuffled, type Round, type RoundSource } from "@/lib/activities3d/types";

export type GameApi = {
  /** 0-based round index. */
  round: number;
  results: boolean[];
  /** True while feedback for the last answer is showing. */
  locked: boolean;
  /** Record this round's result. `message` replaces the default "Not quite!" when wrong. */
  answer: (correct: boolean, message?: string) => void;
};

/**
 * Intro → one continuous 3D play of 10 rounds → stars. Unlike the 2D GameShell the
 * scene is mounted once per play, so engines keep their world between rounds.
 */
export function Game3DShell({
  meta,
  icon,
  onScore,
  children,
}: {
  meta: ActivityMeta;
  icon: LucideIcon;
  onScore: ActivityProps["onScore"];
  children: (api: GameApi) => ReactNode;
}) {
  const rounds = ACTIVITY_GAME_ROUNDS;
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [round, setRound] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [feedback, setFeedback] = useState<{ correct: boolean; text: string } | null>(null);
  const [play, setPlay] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const busy = useRef(false);
  const resultsRef = useRef<boolean[]>([]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const score = results.filter(Boolean).length;

  const answer = useCallback(
    (correct: boolean, message?: string) => {
      if (busy.current) return;
      busy.current = true;
      const next = [...resultsRef.current, correct];
      resultsRef.current = next;
      setResults(next);
      timer.current = setTimeout(
        () => {
          busy.current = false;
          setFeedback(null);
          if (next.length >= rounds) {
            const s = next.filter(Boolean).length;
            setPhase("done");
            onScore(s, rounds);
            if (s / rounds >= 0.6) burst();
          } else setRound(next.length);
        },
        correct ? 1000 : 1900,
      );
      setFeedback({ correct, text: correct ? pick(PRAISE) : (message ?? "Not quite!") });
    },
    [rounds, onScore],
  );

  const start = () => {
    clearTimeout(timer.current);
    busy.current = false;
    resultsRef.current = [];
    setResults([]);
    setRound(0);
    setFeedback(null);
    setPlay((p) => p + 1);
    setPhase("play");
  };

  return (
    <Stage>
      {phase === "intro" && <Intro meta={meta} icon={icon} cta="Start game" onStart={start} />}

      {phase === "play" && (
        <div className="flex flex-1 flex-col gap-3 p-3 sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2 rounded-full bg-white/85 px-3 py-1.5 text-sm font-bold shadow-sm">
              <GameIcon icon={icon} /> <span className="truncate">{meta.title}</span>
            </div>
            <div className="hidden gap-1 sm:flex" aria-label={`Round ${Math.min(round + 1, rounds)} of ${rounds}`}>
              {Array.from({ length: rounds }, (_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-2.5 w-5 rounded-full transition-colors",
                    i < results.length ? (results[i] ? "bg-[#22C55E]" : "bg-[#F87171]") : i === round ? "bg-[#F97316]" : "bg-[#FED7AA]",
                  )}
                />
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <HowToPlay meta={meta} />
              <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 text-sm font-bold shadow-sm" aria-label={`Score ${score}`}>
                <Star className="size-4 fill-[#F59E0B] text-[#F59E0B]" aria-hidden /> {score}
                <span className="font-medium text-[#78716C] sm:hidden">· {Math.min(round + 1, rounds)}/{rounds}</span>
              </div>
            </div>
          </div>
          <div className="relative">
            <div key={play}>{children({ round, results, locked: feedback !== null, answer })}</div>
            <AnimatePresence>
              {feedback && (
                <motion.div
                  initial={{ opacity: 0, y: 16, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0 }}
                  role="status"
                  className={cn(
                    "pointer-events-none absolute inset-x-0 top-[40%] z-20 mx-auto w-fit max-w-[90%] rounded-full px-6 py-3 text-center text-base font-bold text-white shadow-lg sm:text-lg",
                    feedback.correct ? "bg-[#16A34A]" : "bg-[#DC2626]",
                  )}
                >
                  {feedback.correct ? <Check className="mr-1.5 inline size-5 align-[-3px]" aria-hidden /> : <X className="mr-1.5 inline size-5 align-[-3px]" aria-hidden />}
                  {feedback.text}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      )}

      {phase === "done" && <ResultScreen score={score} rounds={rounds} onReplay={start} />}
    </Stage>
  );
}

/** Question card floating over the top of a 3D scene. */
export function PromptCard({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("pointer-events-auto relative z-10 order-1 mx-auto mb-2 flex w-full max-w-xl items-center justify-center gap-2 rounded-2xl bg-white/95 px-4 py-2.5 shadow-sm ring-1 ring-[#FED7AA] backdrop-blur sm:absolute sm:inset-x-3 sm:top-3 sm:mb-0 sm:w-auto sm:shadow-lg", className)}>
      <p className="text-center text-[15px] font-bold leading-snug text-[#1C1917] sm:text-xl">{text}</p>
      <SpeakButton text={text.replace(/_+/g, "blank")} className="bg-[#FFEDD5]" />
    </div>
  );
}

/** Row of big round buttons along the bottom of a scene (lanes, moves, bins). */
export function ControlBar({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("pointer-events-auto relative z-10 order-3 mt-2 flex flex-wrap items-center justify-center gap-2 sm:absolute sm:inset-x-0 sm:bottom-3 sm:mt-0 sm:px-3", className)}>{children}</div>;
}

export function ControlButton({
  children,
  onClick,
  label,
  active,
  disabled,
  className,
}: {
  children: ReactNode;
  onClick: () => void;
  label: string;
  active?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn(
        "flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-2xl px-3 text-sm font-bold shadow-[0_4px_0_rgba(154,52,18,0.25)] transition-colors disabled:opacity-50",
        active ? "bg-[#EA580C] text-white" : "bg-white/95 text-[#1C1917] hover:bg-[#FFEDD5]",
        className,
      )}
    >
      {children}
    </motion.button>
  );
}

/** Use the round's options with the shell's 10 rounds, cycling if there are fewer. */
export function roundAt<T>(list: T[], round: number): T {
  return list[round % list.length]!;
}

/**
 * Resolves a round source for one play: shuffled, exactly `n` rounds (cycling
 * when there are fewer), each with at most `maxOptions` shuffled options.
 */
export function prepRounds(src: RoundSource, n: number, maxOptions: number): Round[] {
  const list = typeof src === "function" ? src() : shuffled(src);
  return Array.from({ length: n }, (_, i) => {
    const r = list[i % list.length]!;
    const wrong = shuffled([...new Set(r.options)].filter((o) => o !== r.answer)).slice(0, maxOptions - 1);
    return { ...r, options: shuffled([r.answer, ...wrong]) };
  });
}
