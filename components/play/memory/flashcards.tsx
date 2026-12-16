"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeftRight, Check, RotateCcw, Shuffle, Volume2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { PlayFrame, ResultCard, sfx, speakText, usePlaySave, useReward } from "../kit";
import type { PlayProps } from "../router";
import { DeckPicker } from "./deck-picker";
import type { Deck } from "./decks";

/** Leitner boxes 0–4: a card moves up a box when known and back to 0 when missed. */
const BOXES = ["New", "Learning", "Getting there", "Almost", "Mastered"];
const BOX_COLORS = ["#94A3B8", "#F97316", "#F59E0B", "#84CC16", "#22C55E"];
type Save = { boxes: Record<string, Record<string, number>> };

export function Flashcards({ item, grade }: PlayProps) {
  const [deck, setDeck] = useState<Deck | null>(null);
  const { data, save } = usePlaySave<Save>(item.key);
  const [boxes, setBoxes] = useState<Save["boxes"]>({});
  useEffect(() => {
    if (data?.boxes) setBoxes(data.boxes);
  }, [data]);

  const updateBox = useCallback(
    (deckId: string, front: string, box: number) => {
      setBoxes((prev) => {
        const next = { ...prev, [deckId]: { ...(prev[deckId] ?? {}), [front]: box } };
        save({ boxes: next });
        return next;
      });
    },
    [save],
  );

  return (
    <PlayFrame item={item}>
      <div className="relative flex flex-1 flex-col bg-[radial-gradient(ellipse_at_top,#3B1D0E_0%,#0B1020_60%)]">
        {deck ? (
          <Study key={deck.id} deck={deck} itemKey={item.key} boxes={boxes[deck.id] ?? {}} onBox={(front, box) => updateBox(deck.id, front, box)} onExit={() => setDeck(null)} />
        ) : (
          <DeckPicker grade={grade} title="Pick a deck to study" subtitle="Flip each card, then say whether you knew it. Cards you miss come back sooner." onPick={setDeck} />
        )}
      </div>
    </PlayFrame>
  );
}

function Study({ deck, itemKey, boxes, onBox, onExit }: { deck: Deck; itemKey: string; boxes: Record<string, number>; onBox: (front: string, box: number) => void; onExit: () => void }) {
  const { reward, last } = useReward(itemKey);
  const [reverse, setReverse] = useState(false);
  const [round, setRound] = useState(0);
  // Least-known cards first, shuffled within each box.
  const initial = useMemo(() => {
    const byBox = [...deck.cards].map((c) => ({ c, b: boxes[c.front] ?? 0, r: Math.random() }));
    byBox.sort((a, b) => a.b - b.b || a.r - b.r);
    return byBox.map((x) => x.c);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deck, round]);
  const [queue, setQueue] = useState(initial);
  const [flipped, setFlipped] = useState(false);
  const [firstTry, setFirstTry] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState(false);

  useEffect(() => {
    setQueue(initial);
    setFirstTry({});
    setDone(false);
    setFlipped(false);
  }, [initial]);

  const card = queue[0];
  const known = Object.values(firstTry).filter(Boolean).length;

  const answer = useCallback(
    (knew: boolean) => {
      if (!card || !flipped) return;
      sfx(knew ? "correct" : "flip");
      const box = boxes[card.front] ?? 0;
      onBox(card.front, knew ? Math.min(4, box + 1) : 0);
      setFirstTry((f) => (card.front in f ? f : { ...f, [card.front]: knew }));
      setFlipped(false);
      setQueue((q) => {
        const rest = q.slice(1);
        if (knew) return rest;
        // Missed: bring it back three cards later.
        const at = Math.min(3, rest.length);
        return [...rest.slice(0, at), card, ...rest.slice(at)];
      });
    },
    [card, flipped, boxes, onBox],
  );

  useEffect(() => {
    if (!done && queue.length === 0 && deck.cards.length) {
      setDone(true);
      void reward(known, deck.cards.length);
    }
  }, [queue.length, done, deck.cards.length, known, reward]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        setFlipped((f) => {
          if (!f) sfx("flip");
          return !f;
        });
      }
      if (e.key === "1" || e.key === "ArrowLeft") answer(false);
      if (e.key === "2" || e.key === "ArrowRight") answer(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer]);

  const counts = BOXES.map((_, i) => deck.cards.filter((c) => (boxes[c.front] ?? 0) === i).length);
  const front = card ? (reverse ? card.back : card.front) : "";
  const back = card ? (reverse ? card.front : card.back) : "";

  if (done) {
    const percent = Math.round((known / deck.cards.length) * 100);
    return (
      <div className="flex flex-1 items-center justify-center p-4">
        <ResultCard
          title={percent >= 90 ? "Memory master!" : percent >= 60 ? "Great revision!" : "Keep practising!"}
          percent={percent}
          reward={last}
          lines={[
            { label: "Knew first time", value: `${known}/${deck.cards.length}` },
            { label: "Mastered", value: counts[4] },
          ]}
          onReplay={() => setRound((r) => r + 1)}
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
    <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 py-5 sm:py-8">
      {/* Box meter */}
      <div className="flex items-center justify-between gap-3">
        <button type="button" onClick={onExit} className="text-sm font-semibold text-white/70 hover:text-white">
          ← Decks
        </button>
        <p className="truncate text-sm font-semibold">{deck.title}</p>
        <div className="flex gap-1.5">
          <button type="button" onClick={() => setReverse((r) => !r)} className={cn("inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition", reverse ? "bg-amber-400 text-slate-900" : "bg-white/10 hover:bg-white/20")} aria-pressed={reverse}>
            <ArrowLeftRight className="size-3.5" /> Reverse
          </button>
          <button type="button" onClick={() => setRound((r) => r + 1)} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/10 px-2.5 text-xs font-semibold hover:bg-white/20">
            <Shuffle className="size-3.5" /> Restart
          </button>
        </div>
      </div>
      <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-white/10" aria-label="Cards in each box">
        {counts.map((n, i) => (
          <motion.div key={i} layout className="h-full" style={{ background: BOX_COLORS[i], width: `${(n / deck.cards.length) * 100}%` }} title={`${BOXES[i]}: ${n}`} />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[11px] text-white/60">
        {BOXES.map((b, i) => (
          <span key={b} className="inline-flex items-center gap-1">
            <span className="size-2 rounded-full" style={{ background: BOX_COLORS[i] }} /> {b} {counts[i]}
          </span>
        ))}
      </div>

      {/* Card */}
      <div className="relative mt-6 flex flex-1 items-center justify-center [perspective:1400px]">
        <AnimatePresence mode="popLayout">
          {card && (
            <motion.button
              key={card.front + queue.length}
              type="button"
              onClick={() => {
                sfx("flip");
                setFlipped((f) => !f);
              }}
              initial={{ opacity: 0, x: 80, rotate: 4 }}
              animate={{ opacity: 1, x: 0, rotate: 0 }}
              exit={{ opacity: 0, x: -80, rotate: -4 }}
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
              className="relative aspect-[3/2] w-full max-w-xl cursor-pointer [transform-style:preserve-3d]"
              aria-label={flipped ? `Answer: ${back}. Tap to flip back.` : `${front}. Tap to see the answer.`}
            >
              <motion.div className="absolute inset-0 [transform-style:preserve-3d]" animate={{ rotateY: flipped ? 180 : 0 }} transition={{ duration: 0.5, ease: [0.4, 0.2, 0.2, 1] }}>
                <Face color={deck.color} label="Question">
                  {front}
                </Face>
                <Face color={deck.color} label="Answer" back>
                  {back}
                </Face>
              </motion.div>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Controls */}
      <div className="mt-6 flex items-center justify-center gap-3">
        {flipped ? (
          <>
            <button type="button" onClick={() => answer(false)} className="inline-flex h-14 flex-1 max-w-52 items-center justify-center gap-2 rounded-2xl bg-rose-500 font-bold shadow-lg shadow-rose-500/30 transition hover:brightness-110 active:scale-95">
              <X className="size-5" /> Again
            </button>
            <button type="button" onClick={() => answer(true)} className="inline-flex h-14 flex-1 max-w-52 items-center justify-center gap-2 rounded-2xl bg-emerald-500 font-bold shadow-lg shadow-emerald-500/30 transition hover:brightness-110 active:scale-95">
              <Check className="size-5" /> I knew it
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              sfx("flip");
              setFlipped(true);
            }}
            className="inline-flex h-14 w-full max-w-sm items-center justify-center gap-2 rounded-2xl bg-white font-bold text-slate-900 shadow-lg transition hover:bg-amber-50 active:scale-95"
          >
            <RotateCcw className="size-4" /> Flip card
          </button>
        )}
        <button type="button" onClick={() => speakText(flipped ? back : front)} className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-white/10 transition hover:bg-white/20" aria-label="Read aloud">
          <Volume2 className="size-5" />
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-white/50">
        {queue.length} card{queue.length === 1 ? "" : "s"} left · Space to flip · 1 Again · 2 Knew it
      </p>
    </div>
  );
}

function Face({ children, color, label, back }: { children: React.ReactNode; color: string; label: string; back?: boolean }) {
  return (
    <div
      className={cn("absolute inset-0 flex flex-col items-center justify-center rounded-[28px] p-6 text-center shadow-2xl [backface-visibility:hidden]", back ? "bg-white text-slate-900 [transform:rotateY(180deg)]" : "text-white")}
      style={back ? undefined : { background: `linear-gradient(145deg, ${color}, #1E1B4B)` }}
    >
      <span className={cn("absolute left-5 top-4 text-[11px] font-bold uppercase tracking-[0.2em]", back ? "text-slate-400" : "text-white/60")}>{label}</span>
      {!back && <span className="absolute right-5 top-4 size-3 rounded-full bg-white/40" />}
      <span className={cn("font-bold leading-tight", String(children).length > 30 ? "text-2xl sm:text-3xl" : "text-4xl sm:text-5xl")}>{children}</span>
      {back && <span className="absolute inset-x-8 bottom-5 h-1.5 rounded-full" style={{ background: color }} />}
    </div>
  );
}

