"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Flame, Zap } from "lucide-react";
import { pickOne, shuffled } from "@/lib/play/questions";
import { cn } from "@/lib/utils";
import { PlayFrame, ResultCard, sfx, useReward } from "../kit";
import type { PlayProps } from "../router";
import { DeckPicker } from "./deck-picker";
import type { Deck } from "./decks";

const GAME_SECONDS = 60;
/** Ten correct answers in a round count as a full score. */
const TARGET = 10;

type Q = { prompt: string; answer: string; options: string[]; reverse: boolean };

function makeQ(deck: Deck, last?: string): Q {
  let card = pickOne(deck.cards);
  for (let i = 0; i < 5 && card.front === last; i++) card = pickOne(deck.cards);
  const reverse = Math.random() < 0.3;
  const answer = reverse ? card.front : card.back;
  const wrong = shuffled(deck.cards.filter((c) => c.front !== card.front).map((c) => (reverse ? c.front : c.back)))
    .filter((v, i, a) => v !== answer && a.indexOf(v) === i)
    .slice(0, 3);
  return { prompt: reverse ? card.back : card.front, answer, options: shuffled([answer, ...wrong]), reverse };
}

export function QuickRecall({ item, grade }: PlayProps) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [game, setGame] = useState(0);
  return (
    <PlayFrame item={item}>
      <div className="flex flex-1 flex-col bg-[radial-gradient(ellipse_at_top,#4A1010_0%,#0B1020_65%)]">
        {deck ? (
          <Game key={`${deck.id}-${game}`} deck={deck} itemKey={item.key} onReplay={() => setGame((g) => g + 1)} onExit={() => setDeck(null)} />
        ) : (
          <DeckPicker grade={grade} title="Quick Recall" subtitle="60 seconds. Answer fast, keep your streak and multiply your points!" minCards={4} onPick={setDeck} />
        )}
      </div>
    </PlayFrame>
  );
}

function Game({ deck, itemKey, onReplay, onExit }: { deck: Deck; itemKey: string; onReplay: () => void; onExit: () => void }) {
  const [phase, setPhase] = useState<"ready" | "play" | "done">("ready");
  const [count, setCount] = useState(3);
  const [seconds, setSeconds] = useState(GAME_SECONDS);
  const [q, setQ] = useState<Q>(() => makeQ(deck));
  const [chosen, setChosen] = useState<string | null>(null);
  const [points, setPoints] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [pop, setPop] = useState<{ id: number; text: string } | null>(null);
  const { reward, last } = useReward(itemKey);
  const mult = Math.min(4, 1 + Math.floor(streak / 3));
  const sent = useRef(false);

  useEffect(() => {
    if (phase !== "ready") return;
    if (count === 0) {
      sfx("whoosh");
      setPhase("play");
      return;
    }
    sfx("tick");
    const t = setTimeout(() => setCount((c) => c - 1), 700);
    return () => clearTimeout(t);
  }, [phase, count]);

  useEffect(() => {
    if (phase !== "play") return;
    if (seconds <= 0) {
      setPhase("done");
      return;
    }
    const t = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, seconds]);

  useEffect(() => {
    if (phase === "done" && !sent.current) {
      sent.current = true;
      void reward(Math.min(correct, TARGET), TARGET);
    }
  }, [phase, correct, reward]);

  const choose = useCallback(
    (opt: string) => {
      if (chosen || phase !== "play") return;
      setChosen(opt);
      setAnswered((a) => a + 1);
      if (opt === q.answer) {
        sfx("correct");
        const gained = 10 * mult;
        setPoints((p) => p + gained);
        setCorrect((c) => c + 1);
        setStreak((s) => {
          setBestStreak((b) => Math.max(b, s + 1));
          return s + 1;
        });
        setPop({ id: Date.now(), text: `+${gained}` });
      } else {
        sfx("wrong");
        setStreak(0);
      }
      setTimeout(
        () => {
          setChosen(null);
          setQ((prev) => makeQ(deck, prev.prompt));
        },
        opt === q.answer ? 280 : 900,
      );
    },
    [chosen, phase, q, mult, deck],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const i = Number(e.key) - 1;
      if (i >= 0 && i < q.options.length) choose(q.options[i]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [q, choose]);

  const accuracy = answered ? Math.round((correct / answered) * 100) : 0;
  const ringPct = useMemo(() => seconds / GAME_SECONDS, [seconds]);

  if (phase === "ready") {
    return (
      <div className="flex flex-1 items-center justify-center">
        <AnimatePresence mode="popLayout">
          <motion.span key={count} initial={{ scale: 2.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} className="text-8xl font-black text-amber-300 drop-shadow-[0_0_40px_rgba(251,191,36,0.6)]">
            {count || "GO!"}
          </motion.span>
        </AnimatePresence>
      </div>
    );
  }

  if (phase === "done") {
    const percent = Math.round((Math.min(correct, TARGET) / TARGET) * 100);
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <ResultCard
          title={`${points} points!`}
          percent={percent}
          reward={last}
          lines={[
            { label: "Correct", value: correct },
            { label: "Accuracy", value: `${accuracy}%` },
            { label: "Best streak", value: bestStreak },
            { label: "Answered", value: answered },
          ]}
          onReplay={onReplay}
          extra={
            <button type="button" onClick={onExit} className="mt-3 text-sm font-semibold text-slate-500 hover:text-slate-800">
              Choose another deck
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 py-5 sm:py-8">
      <div className="flex items-center justify-between">
        <div className="relative size-16">
          <svg viewBox="0 0 64 64" className="size-full -rotate-90" aria-hidden>
            <circle cx="32" cy="32" r="28" stroke="rgba(255,255,255,0.12)" strokeWidth="6" fill="none" />
            <circle cx="32" cy="32" r="28" stroke={seconds <= 10 ? "#F43F5E" : "#FBBF24"} strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray={2 * Math.PI * 28} strokeDashoffset={2 * Math.PI * 28 * (1 - ringPct)} className="transition-[stroke-dashoffset] duration-1000 ease-linear" />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-lg font-black tabular-nums" aria-label={`${seconds} seconds left`}>
            {seconds}
          </span>
        </div>
        <div className="relative text-center">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">Points</p>
          <p className="text-3xl font-black tabular-nums">{points}</p>
          <AnimatePresence>
            {pop && (
              <motion.span key={pop.id} initial={{ y: 0, opacity: 1 }} animate={{ y: -30, opacity: 0 }} transition={{ duration: 0.8 }} className="absolute -right-10 top-2 font-black text-emerald-300">
                {pop.text}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        <div className={cn("flex flex-col items-center rounded-2xl px-3 py-2 transition", mult > 1 ? "bg-orange-500/20 text-orange-300" : "bg-white/5 text-white/50")}>
          <span className="inline-flex items-center gap-1 text-xl font-black">
            <Flame className={cn("size-5", mult > 1 && "animate-[flicker_0.6s_ease-in-out_infinite]")} /> ×{mult}
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-wider">streak {streak}</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-center py-6">
        <AnimatePresence mode="wait">
          <motion.div key={q.prompt + answered} initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -20 }} transition={{ duration: 0.18 }} className="rounded-3xl bg-white p-6 text-center text-slate-900 shadow-2xl sm:p-8">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-slate-400">{q.reverse ? "Which word means…" : "What does this mean?"}</p>
            <p className={cn("mt-2 font-black leading-tight", q.prompt.length > 28 ? "text-2xl" : "text-4xl")}>{q.prompt}</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
          {q.options.map((opt, i) => {
            const state = chosen ? (opt === q.answer ? "right" : opt === chosen ? "wrong" : "idle") : "idle";
            return (
              <button
                key={opt}
                type="button"
                onClick={() => choose(opt)}
                className={cn(
                  "flex min-h-14 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left font-bold transition active:scale-[0.98]",
                  state === "right" && "border-emerald-400 bg-emerald-400 text-emerald-950",
                  state === "wrong" && "border-rose-400 bg-rose-500 text-white",
                  state === "idle" && "border-white/15 bg-white/10 hover:border-white/40 hover:bg-white/15",
                )}
              >
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-black/20 text-xs">{i + 1}</span>
                <span className="text-sm sm:text-base">{opt}</span>
              </button>
            );
          })}
        </div>
      </div>
      <p className="flex items-center justify-center gap-1.5 text-xs text-white/50">
        <Zap className="size-3.5" /> Every 3 in a row raises your multiplier (up to ×4)
      </p>
    </div>
  );
}
