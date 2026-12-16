"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Timer } from "lucide-react";
import { shuffled } from "@/lib/play/questions";
import { cn } from "@/lib/utils";
import { PlayFrame, ResultCard, sfx, useReward } from "../kit";
import type { PlayProps } from "../router";
import { DeckPicker } from "./deck-picker";
import type { Card, Deck } from "./decks";

const PER_ROUND = 5;
const ROUNDS = 4;
const ROUND_SECONDS = 45;
const LINE_COLORS = ["#22D3EE", "#A3E635", "#F472B6", "#FBBF24", "#818CF8"];

export function WordMatch({ item, grade }: PlayProps) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [game, setGame] = useState(0);
  return (
    <PlayFrame item={item}>
      <div className="flex flex-1 flex-col bg-[radial-gradient(ellipse_at_top,#0C3B4A_0%,#0B1020_65%)]">
        {deck ? (
          <Game key={`${deck.id}-${game}`} deck={deck} itemKey={item.key} onReplay={() => setGame((g) => g + 1)} onExit={() => setDeck(null)} />
        ) : (
          <DeckPicker grade={grade} title="Word Match" subtitle="Tap a word, then tap its meaning to connect them. Beat the clock!" minCards={PER_ROUND} onPick={setDeck} />
        )}
      </div>
    </PlayFrame>
  );
}

function Game({ deck, itemKey, onReplay, onExit }: { deck: Deck; itemKey: string; onReplay: () => void; onExit: () => void }) {
  const rounds = useMemo(() => {
    const pool = shuffled(deck.cards);
    const total = Math.min(ROUNDS, Math.floor(pool.length / PER_ROUND));
    return Array.from({ length: total }, (_, i) => pool.slice(i * PER_ROUND, (i + 1) * PER_ROUND));
  }, [deck]);
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [timeBonus, setTimeBonus] = useState(0);
  const [done, setDone] = useState(false);
  const { reward, last } = useReward(itemKey);
  const max = rounds.length * PER_ROUND;

  const finishRound = useCallback(
    (correct: number, secondsLeft: number) => {
      setScore((s) => s + correct);
      setTimeBonus((b) => b + secondsLeft);
      if (roundIdx + 1 >= rounds.length) {
        setDone(true);
      } else setRoundIdx((r) => r + 1);
    },
    [roundIdx, rounds.length],
  );

  const sent = useRef(false);
  useEffect(() => {
    if (done && !sent.current) {
      sent.current = true;
      void reward(score, max);
    }
  }, [done, score, max, reward]);

  if (done) {
    const percent = Math.round((score / max) * 100);
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <ResultCard
          title={percent === 100 ? "Perfect matching!" : percent >= 60 ? "Nicely linked!" : "Good try!"}
          percent={percent}
          reward={last}
          lines={[
            { label: "Matched", value: `${score}/${max}` },
            { label: "Mistakes", value: mistakes },
            { label: "Time bonus", value: `${timeBonus}s` },
            { label: "Rounds", value: rounds.length },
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
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-3 py-4 sm:px-6 sm:py-6">
      <div className="mb-4 flex items-center justify-between text-sm">
        <button type="button" onClick={onExit} className="font-semibold text-white/70 hover:text-white">
          ← Decks
        </button>
        <span className="font-semibold">
          Round {roundIdx + 1} of {rounds.length}
        </span>
        <span className="rounded-full bg-white/10 px-3 py-1.5 font-bold tabular-nums">{score} matched</span>
      </div>
      <Round key={roundIdx} cards={rounds[roundIdx]} onMistake={() => setMistakes((m) => m + 1)} onDone={finishRound} />
    </div>
  );
}

function Round({ cards, onMistake, onDone }: { cards: Card[]; onMistake: () => void; onDone: (correct: number, secondsLeft: number) => void }) {
  const left = useMemo(() => shuffled(cards.map((c, i) => ({ i, text: c.front }))), [cards]);
  const right = useMemo(() => shuffled(cards.map((c, i) => ({ i, text: c.back }))), [cards]);
  const [sel, setSel] = useState<number | null>(null);
  const [links, setLinks] = useState<Record<number, boolean>>({}); // card index → first try correct
  const [wrong, setWrong] = useState<{ l: number; r: number } | null>(null);
  const [missed, setMissed] = useState<Set<number>>(new Set());
  const [seconds, setSeconds] = useState(ROUND_SECONDS);
  const [pointer, setPointer] = useState<{ x: number; y: number } | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const leftRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const rightRefs = useRef<Record<number, HTMLButtonElement | null>>({});
  const [, force] = useState(0);
  const ended = useRef(false);

  const matchedCount = Object.keys(links).length;

  useLayoutEffect(() => {
    const onResize = () => force((n) => n + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (ended.current) return;
    if (matchedCount === cards.length || seconds <= 0) {
      ended.current = true;
      const correct = Object.values(links).filter(Boolean).length;
      setTimeout(() => onDone(correct, Math.max(0, seconds)), 700);
      return;
    }
    const t = setTimeout(() => {
      setSeconds((s) => s - 1);
      if (seconds <= 6) sfx("tick");
    }, 1000);
    return () => clearTimeout(t);
  }, [seconds, matchedCount, cards.length, links, onDone]);

  const anchor = (el: HTMLElement | null | undefined, side: "l" | "r") => {
    const b = box.current?.getBoundingClientRect();
    const r = el?.getBoundingClientRect();
    if (!b || !r) return null;
    return { x: (side === "l" ? r.right : r.left) - b.left, y: r.top + r.height / 2 - b.top };
  };

  const pickRight = (ri: number) => {
    if (sel === null || ri in links) return;
    if (ri === sel) {
      sfx("correct");
      setLinks((l) => ({ ...l, [sel]: !missed.has(sel) }));
      setSel(null);
      setPointer(null);
    } else {
      sfx("wrong");
      onMistake();
      setMissed((m) => new Set(m).add(sel));
      setWrong({ l: sel, r: ri });
      setTimeout(() => setWrong(null), 600);
    }
  };

  const colorOf = (i: number) => LINE_COLORS[i % LINE_COLORS.length];
  const itemCls = "relative z-10 w-full rounded-2xl border-2 px-3 py-3 text-left text-sm font-bold transition sm:px-4 sm:text-base";

  return (
    <div className="flex flex-1 flex-col">
      <div className="mb-4 flex items-center gap-3">
        <Timer className={cn("size-5", seconds <= 10 ? "text-rose-400" : "text-cyan-300")} />
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-white/10">
          <motion.div className={cn("h-full rounded-full", seconds <= 10 ? "bg-rose-400" : "bg-cyan-400")} animate={{ width: `${(seconds / ROUND_SECONDS) * 100}%` }} transition={{ duration: 1, ease: "linear" }} />
        </div>
        <span className="w-8 text-right font-bold tabular-nums">{seconds}</span>
      </div>
      <div
        ref={box}
        className="relative grid flex-1 grid-cols-2 content-center gap-x-10 gap-y-3 sm:gap-x-24"
        onPointerMove={(e) => {
          if (sel === null) return;
          const b = box.current!.getBoundingClientRect();
          setPointer({ x: e.clientX - b.left, y: e.clientY - b.top });
        }}
      >
        <svg className="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden>
          {Object.keys(links).map((k) => {
            const i = Number(k);
            const a = anchor(leftRefs.current[i], "l");
            const b = anchor(rightRefs.current[i], "r");
            if (!a || !b) return null;
            return <motion.path key={i} d={`M${a.x} ${a.y} C${(a.x + b.x) / 2} ${a.y}, ${(a.x + b.x) / 2} ${b.y}, ${b.x} ${b.y}`} stroke={colorOf(i)} strokeWidth="4" fill="none" strokeLinecap="round" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }} />;
          })}
          {sel !== null && pointer && (() => {
            const a = anchor(leftRefs.current[sel], "l");
            return a ? <path d={`M${a.x} ${a.y} L${pointer.x} ${pointer.y}`} stroke="#FFFFFF" strokeOpacity=".5" strokeWidth="3" strokeDasharray="6 6" fill="none" /> : null;
          })()}
          {wrong && (() => {
            const a = anchor(leftRefs.current[wrong.l], "l");
            const b = anchor(rightRefs.current[wrong.r], "r");
            return a && b ? <path d={`M${a.x} ${a.y} L${b.x} ${b.y}`} stroke="#F43F5E" strokeWidth="4" fill="none" strokeLinecap="round" /> : null;
          })()}
        </svg>
        <div className="flex flex-col gap-3">
          {left.map((w) => {
            const done = w.i in links;
            return (
              <motion.button
                key={w.i}
                ref={(el) => {
                  leftRefs.current[w.i] = el;
                }}
                type="button"
                disabled={done}
                onClick={() => {
                  sfx("click");
                  setSel(w.i);
                }}
                animate={wrong?.l === w.i ? { x: [0, -6, 6, 0] } : {}}
                className={cn(itemCls, done ? "border-transparent text-slate-900" : sel === w.i ? "border-white bg-white text-slate-900 shadow-[0_0_0_4px_rgba(255,255,255,0.2)]" : "border-white/20 bg-white/10 text-white hover:bg-white/20")}
                style={done ? { background: colorOf(w.i) } : undefined}
              >
                {w.text}
              </motion.button>
            );
          })}
        </div>
        <div className="flex flex-col gap-3">
          {right.map((m) => {
            const done = m.i in links;
            return (
              <motion.button
                key={m.i}
                ref={(el) => {
                  rightRefs.current[m.i] = el;
                }}
                type="button"
                disabled={done || sel === null}
                onClick={() => pickRight(m.i)}
                animate={wrong?.r === m.i ? { x: [0, 6, -6, 0] } : {}}
                className={cn(itemCls, "text-[13px] font-semibold sm:text-sm", done ? "border-transparent text-slate-900" : sel !== null ? "border-cyan-300/50 bg-white/10 text-white hover:bg-white/20" : "border-white/10 bg-white/5 text-white/80")}
                style={done ? { background: colorOf(m.i) } : undefined}
              >
                {m.text}
              </motion.button>
            );
          })}
        </div>
      </div>
      <p className="mt-4 text-center text-xs text-white/50">{sel === null ? "Tap a word on the left to start a link." : "Now tap its meaning on the right."}</p>
    </div>
  );
}
