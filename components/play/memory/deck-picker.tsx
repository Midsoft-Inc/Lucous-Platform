"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Layers, Plus } from "lucide-react";
import { api } from "@/lib/client/api";
import type { CreationView } from "@/lib/play/creations";
import { cn } from "@/lib/utils";
import { BUILTIN_DECKS, type Card, type Deck } from "./decks";

/** Built-in decks plus the learner's own decks from Deck Maker. */
export function useDecks() {
  const [mine, setMine] = useState<Deck[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api<{ creations: CreationView[] }>("/api/student/play/creations?kind=deck&full=1")
      .then((r) =>
        setMine(
          r.creations
            .map((c) => ({
              id: c.id,
              title: c.title,
              subject: "My deck",
              color: String(c.data?.color ?? "#16A34A"),
              cards: ((c.data?.cards as Card[] | undefined) ?? []).filter((x) => x.front?.trim() && x.back?.trim()),
              custom: true,
            }))
            .filter((d) => d.cards.length >= 2),
        ),
      )
      .catch(() => undefined)
      .finally(() => setLoading(false));
  }, []);
  return { decks: useMemo(() => [...mine, ...BUILTIN_DECKS], [mine]), loading };
}

/** Grid of decks to choose from, shown before every memory game starts. */
export function DeckPicker({ title, subtitle, minCards = 2, onPick, grade }: { title: string; subtitle: string; minCards?: number; onPick: (deck: Deck) => void; grade?: number }) {
  const { decks: all, loading } = useDecks();
  // Built-in decks for this class only; the learner's own decks always show.
  const decks = useMemo(() => all.filter((d) => !grade || !d.grades || (grade >= d.grades[0] && grade <= d.grades[1])), [all, grade]);
  const subjects = useMemo(() => ["All", ...new Set(decks.map((d) => d.subject))], [decks]);
  const [filter, setFilter] = useState("All");
  const shown = decks.filter((d) => filter === "All" || d.subject === filter);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10">
      <div className="text-center">
        <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
        <p className="mt-1 text-sm text-white/70">{subtitle}</p>
        {grade && <p className="mt-2 inline-block rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-amber-200">Class {grade} decks</p>}
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-1.5">
        {subjects.map((s) => (
          <button key={s} type="button" onClick={() => setFilter(s)} className={cn("rounded-full px-3 py-1.5 text-xs font-semibold transition", filter === s ? "bg-white text-slate-900" : "bg-white/10 text-white hover:bg-white/20")}>
            {s}
          </button>
        ))}
      </div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Link href={`/lms/student/play/deck-maker${grade ? `?class=${grade}` : ""}`} className="flex min-h-28 items-center gap-3 rounded-2xl border-2 border-dashed border-white/25 p-4 text-white/80 transition hover:border-white/60 hover:text-white">
          <span className="flex size-11 items-center justify-center rounded-xl bg-white/10">
            <Plus className="size-5" />
          </span>
          <span>
            <span className="block font-semibold">Make your own deck</span>
            <span className="text-xs text-white/60">Turn your notes into cards</span>
          </span>
        </Link>
        {shown.map((d, i) => {
          const usable = d.cards.length >= minCards;
          return (
            <motion.button
              key={d.id}
              type="button"
              disabled={!usable}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(i * 0.03, 0.3) }}
              whileHover={usable ? { y: -3 } : undefined}
              onClick={() => onPick(d)}
              className="group relative flex min-h-28 items-center gap-3 overflow-hidden rounded-2xl bg-white/[0.06] p-4 text-left ring-1 ring-white/10 transition hover:bg-white/[0.1] disabled:opacity-40"
            >
              <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: d.color }} aria-hidden />
              <span className="relative flex size-12 shrink-0 items-center justify-center rounded-xl" style={{ background: `${d.color}33`, color: d.color }}>
                <Layers className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold text-white">{d.title}</span>
                <span className="text-xs text-white/60">
                  {d.subject} · {d.cards.length} cards{!usable && ` (needs ${minCards})`}
                </span>
              </span>
            </motion.button>
          );
        })}
      </div>
      {loading && <p className="mt-4 text-center text-xs text-white/50">Loading your decks…</p>}
    </div>
  );
}
