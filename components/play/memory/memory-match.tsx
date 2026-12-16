"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Clock, MousePointerClick } from "lucide-react";
import { shuffled } from "@/lib/play/questions";
import { cn } from "@/lib/utils";
import { clock, PlayFrame, ResultCard, sfx, useReward } from "../kit";
import type { PlayProps } from "../router";
import { DeckPicker } from "./deck-picker";
import type { Deck } from "./decks";

type Tile = { id: number; pair: number; text: string; side: "term" | "meaning" };
const LEVELS = [
  { pairs: 6, label: "Easy", cols: "grid-cols-3 sm:grid-cols-4" },
  { pairs: 8, label: "Medium", cols: "grid-cols-4" },
  { pairs: 10, label: "Hard", cols: "grid-cols-4 sm:grid-cols-5" },
];

export function MemoryMatch({ item, grade }: PlayProps) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const [round, setRound] = useState(0);

  return (
    <PlayFrame item={item}>
      <div className="flex flex-1 flex-col bg-[radial-gradient(ellipse_at_top,#3B0D3A_0%,#0B1020_65%)]">
        {!deck ? (
          <DeckPicker grade={grade} title="Memory Match" subtitle="Flip two cards at a time and match each word to its meaning." minCards={6} onPick={setDeck} />
        ) : level === null ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
            <div>
              <p className="text-sm text-white/60">{deck.title}</p>
              <h2 className="mt-1 text-2xl font-bold">How many pairs?</h2>
            </div>
            <div className="grid w-full max-w-md grid-cols-3 gap-3">
              {LEVELS.map((l, i) => (
                <button key={l.label} type="button" disabled={deck.cards.length < l.pairs} onClick={() => setLevel(i)} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/10 transition hover:-translate-y-1 hover:bg-white/15 disabled:opacity-30">
                  <span className="block text-3xl font-black">{l.pairs}</span>
                  <span className="text-sm font-semibold text-white/70">{l.label}</span>
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setDeck(null)} className="text-sm font-semibold text-white/60 hover:text-white">
              ← Choose another deck
            </button>
          </div>
        ) : (
          <Board key={`${deck.id}-${level}-${round}`} deck={deck} level={level} itemKey={item.key} onReplay={() => setRound((r) => r + 1)} onExit={() => setLevel(null)} />
        )}
      </div>
    </PlayFrame>
  );
}

function Board({ deck, level, itemKey, onReplay, onExit }: { deck: Deck; level: number; itemKey: string; onReplay: () => void; onExit: () => void }) {
  const cfg = LEVELS[level];
  const tiles = useMemo<Tile[]>(() => {
    const cards = shuffled(deck.cards).slice(0, cfg.pairs);
    return shuffled(cards.flatMap((c, i) => [{ id: i * 2, pair: i, text: c.front, side: "term" as const }, { id: i * 2 + 1, pair: i, text: c.back, side: "meaning" as const }]));
  }, [deck, cfg.pairs]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const [started, setStarted] = useState(false);
  const [combo, setCombo] = useState(0);
  const { reward, last } = useReward(itemKey);
  const finished = matched.size === cfg.pairs;
  const rewarded = useRef(false);

  useEffect(() => {
    if (!started || finished) return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [started, finished]);

  // Perfect play is one move per pair; every extra move costs a little.
  const percent = Math.max(20, Math.min(100, Math.round(100 - ((moves - cfg.pairs) * 100) / (cfg.pairs * 2.5))));
  useEffect(() => {
    if (finished && !rewarded.current) {
      rewarded.current = true;
      void reward(percent, 100);
    }
  }, [finished, percent, reward]);

  const flip = (t: Tile) => {
    if (open.length === 2 || open.includes(t.id) || matched.has(t.pair)) return;
    setStarted(true);
    sfx("flip");
    const next = [...open, t.id];
    setOpen(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = next.map((id) => tiles.find((x) => x.id === id)!);
      if (a.pair === b.pair) {
        setTimeout(() => {
          sfx("correct");
          setMatched((m) => new Set(m).add(a.pair));
          setCombo((c) => c + 1);
          setOpen([]);
        }, 350);
      } else {
        setTimeout(() => {
          sfx("wrong");
          setCombo(0);
          setOpen([]);
        }, 1000);
      }
    }
  };

  if (finished) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <ResultCard
          title={percent >= 90 ? "Perfect memory!" : percent >= 60 ? "Well matched!" : "All pairs found!"}
          percent={percent}
          reward={last}
          lines={[
            { label: "Moves", value: moves },
            { label: "Time", value: clock(seconds) },
          ]}
          onReplay={onReplay}
          extra={
            <button type="button" onClick={onExit} className="mt-3 text-sm font-semibold text-slate-500 hover:text-slate-800">
              Change difficulty
            </button>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-3 py-4 sm:px-4 sm:py-6">
      <div className="mb-4 flex items-center justify-between gap-2 text-sm">
        <button type="button" onClick={onExit} className="font-semibold text-white/70 hover:text-white">
          ← Back
        </button>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 font-semibold tabular-nums">
            <MousePointerClick className="size-4 text-pink-300" /> {moves}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 font-semibold tabular-nums">
            <Clock className="size-4 text-sky-300" /> {clock(seconds)}
          </span>
          <span className="rounded-full bg-white/10 px-3 py-1.5 font-semibold tabular-nums">
            {matched.size}/{cfg.pairs}
          </span>
        </div>
      </div>
      {combo >= 2 && (
        <motion.p key={combo} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mb-2 text-center text-sm font-black uppercase tracking-widest text-amber-300">
          {combo}× combo!
        </motion.p>
      )}
      <div className={cn("grid flex-1 content-center gap-2 sm:gap-3 [perspective:1000px]", cfg.cols)}>
        {tiles.map((t, i) => {
          const isOpen = open.includes(t.id) || matched.has(t.pair);
          const isMatched = matched.has(t.pair);
          return (
            <motion.button
              key={t.id}
              type="button"
              onClick={() => flip(t)}
              initial={{ opacity: 0, scale: 0.6, rotate: -8 }}
              animate={{ opacity: 1, scale: isMatched ? [1, 1.08, 1] : 1, rotate: 0 }}
              transition={{ delay: i * 0.025, type: "spring", stiffness: 260, damping: 20 }}
              className="relative aspect-[4/5] w-full [transform-style:preserve-3d] sm:aspect-[4/3]"
              aria-label={isOpen ? t.text : "Hidden card"}
              disabled={isMatched}
            >
              <motion.div className="absolute inset-0 [transform-style:preserve-3d]" animate={{ rotateY: isOpen ? 180 : 0 }} transition={{ duration: 0.4 }}>
                <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-2xl shadow-lg [backface-visibility:hidden]" style={{ background: "linear-gradient(145deg,#EC4899,#7C3AED)" }}>
                  <svg viewBox="0 0 60 60" className="size-1/2 opacity-80" aria-hidden>
                    <path d="M30 6 L36 24 L54 30 L36 36 L30 54 L24 36 L6 30 L24 24 Z" fill="#FFFFFF" opacity=".85" />
                  </svg>
                  <div className="absolute inset-1.5 rounded-xl border-2 border-white/25" />
                </div>
                <div
                  className={cn(
                    "absolute inset-0 flex items-center justify-center rounded-2xl p-2 text-center font-bold shadow-lg [backface-visibility:hidden] [transform:rotateY(180deg)]",
                    isMatched ? "bg-emerald-400 text-emerald-950" : t.side === "term" ? "bg-white text-slate-900" : "bg-amber-100 text-amber-950",
                    t.text.length > 22 ? "text-[11px] leading-tight sm:text-sm" : t.text.length > 10 ? "text-sm sm:text-base" : "text-lg sm:text-2xl",
                  )}
                >
                  {t.text}
                </div>
              </motion.div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
