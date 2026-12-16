"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ClipboardPaste, GripVertical, Layers, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { CreateActions, useCreation } from "../create/create-kit";
import { PlayFrame } from "../kit";
import type { PlayProps } from "../router";
import type { Card } from "./decks";

const COLORS = ["#16A34A", "#F97316", "#2563EB", "#7C3AED", "#DB2777", "#0EA5E9", "#CA8A04", "#DC2626"];
type DeckData = { cards: Card[]; color: string };
const blank = (): DeckData => ({ cards: [{ front: "", back: "" }, { front: "", back: "" }, { front: "", back: "" }], color: COLORS[0] });
const MAX_CARDS = 100;

export function DeckMaker({ item, creationId }: PlayProps) {
  const doc = useCreation<DeckData>("deck", creationId, blank, "My deck");
  const { data, setData } = doc;
  const [paste, setPaste] = useState("");
  const [showPaste, setShowPaste] = useState(false);

  const update = useCallback((i: number, patch: Partial<Card>) => setData((d) => ({ ...d, cards: d.cards.map((c, j) => (j === i ? { ...c, ...patch } : c)) })), [setData]);
  const valid = data.cards.filter((c) => c.front.trim() && c.back.trim());

  const importPaste = () => {
    const rows = paste
      .split(/\r?\n/)
      .map((l) => l.split(/\s+[-–—:=]\s+|\t/))
      .filter((p) => p.length >= 2 && p[0].trim() && p[1].trim())
      .map((p) => ({ front: p[0].trim().slice(0, 120), back: p.slice(1).join(" - ").trim().slice(0, 200) }));
    if (!rows.length) return;
    setData((d) => ({ ...d, cards: [...d.cards.filter((c) => c.front.trim() || c.back.trim()), ...rows].slice(0, MAX_CARDS) }));
    setPaste("");
    setShowPaste(false);
  };

  const save = () => void doc.save("", { ...data, cards: valid });

  return (
    <PlayFrame
      item={item}
      dark={false}
      actions={<CreateActions kind="deck" title={doc.title} onTitle={doc.setTitle} onSave={save} saving={doc.saving} dirty={doc.dirty} onOpen={(id) => void doc.open(id)} onNew={doc.reset} currentId={doc.id} />}
    >
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:py-8">
        <div className="flex flex-col gap-4 rounded-3xl p-5 text-white shadow-lift sm:flex-row sm:items-center sm:justify-between" style={{ background: `linear-gradient(135deg, ${data.color}, #0F172A)` }}>
          <div className="flex items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-white/20">
              <Layers className="size-6" />
            </span>
            <div>
              <p className="text-lg font-bold">{doc.title || "My deck"}</p>
              <p className="text-sm text-white/75">{valid.length} complete card{valid.length === 1 ? "" : "s"}</p>
            </div>
          </div>
          <div className="flex gap-1.5" role="radiogroup" aria-label="Deck colour">
            {COLORS.map((c) => (
              <button key={c} type="button" role="radio" aria-checked={data.color === c} onClick={() => setData((d) => ({ ...d, color: c }))} className={cn("size-7 rounded-full ring-2 ring-offset-2 ring-offset-transparent transition", data.color === c ? "scale-110 ring-white" : "ring-transparent")} style={{ background: c }} aria-label={c} />
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted">Write a word or question on the left and its meaning or answer on the right.</p>
          <button type="button" onClick={() => setShowPaste((s) => !s)} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold hover:bg-surface-2">
            <ClipboardPaste className="size-4" /> Paste a list
          </button>
        </div>

        <AnimatePresence>
          {showPaste && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-3 rounded-2xl border border-border bg-surface p-4">
                <label htmlFor="paste" className="text-sm font-semibold">
                  One card per line: <span className="font-normal text-muted">word - meaning</span>
                </label>
                <textarea id="paste" value={paste} onChange={(e) => setPaste(e.target.value)} rows={5} placeholder={"Photosynthesis - how plants make food\nCondensation - vapour turning into liquid"} className="mt-2 w-full rounded-xl border border-border bg-surface-2 p-3 text-sm outline-none focus:border-primary/50" />
                <button type="button" onClick={importPaste} className="mt-2 inline-flex h-9 items-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-fg">
                  Add cards
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <ol className="mt-4 space-y-2.5">
          <AnimatePresence initial={false}>
            {data.cards.map((c, i) => (
              <motion.li key={i} layout initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -30 }} className="flex items-start gap-2 rounded-2xl border border-border bg-surface p-2.5 shadow-soft sm:items-center">
                <span className="mt-2.5 flex w-7 shrink-0 items-center justify-center text-xs font-bold text-muted sm:mt-0">
                  <GripVertical className="hidden size-4 opacity-40 sm:block" />
                  {i + 1}
                </span>
                <div className="grid flex-1 gap-2 sm:grid-cols-2">
                  <input value={c.front} onChange={(e) => update(i, { front: e.target.value.slice(0, 120) })} placeholder="Word or question" aria-label={`Card ${i + 1} front`} className="h-11 rounded-xl border border-border bg-surface-2 px-3 text-sm font-semibold outline-none focus:border-primary/50 focus:bg-surface" />
                  <input
                    value={c.back}
                    onChange={(e) => update(i, { back: e.target.value.slice(0, 200) })}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && i === data.cards.length - 1 && data.cards.length < MAX_CARDS) setData((d) => ({ ...d, cards: [...d.cards, { front: "", back: "" }] }));
                    }}
                    placeholder="Meaning or answer"
                    aria-label={`Card ${i + 1} back`}
                    className="h-11 rounded-xl border border-border bg-surface-2 px-3 text-sm outline-none focus:border-primary/50 focus:bg-surface"
                  />
                </div>
                <button type="button" onClick={() => setData((d) => ({ ...d, cards: d.cards.filter((_, j) => j !== i) }))} className="mt-1.5 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger sm:mt-0" aria-label={`Delete card ${i + 1}`}>
                  <Trash2 className="size-4" />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ol>
        <button type="button" disabled={data.cards.length >= MAX_CARDS} onClick={() => setData((d) => ({ ...d, cards: [...d.cards, { front: "", back: "" }] }))} className="mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border py-3 text-sm font-semibold text-muted transition hover:border-primary/40 hover:text-primary disabled:opacity-40">
          <Plus className="size-4" /> Add card
        </button>

        <div className="mt-6 rounded-2xl border border-border bg-surface p-4 text-sm">
          <p className="font-semibold">Play this deck</p>
          <p className="mt-0.5 text-muted">Save it, then pick it under &ldquo;My deck&rdquo; in any memory game.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              ["flashcards", "Flashcards"],
              ["memory-match", "Memory Match"],
              ["word-match", "Word Match"],
              ["quick-recall", "Quick Recall"],
            ].map(([k, label]) => (
              <Link key={k} href={`/lms/student/play/${k}`} className="rounded-full bg-primary-soft px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary-soft/70">
                {label} →
              </Link>
            ))}
          </div>
        </div>
      </div>
    </PlayFrame>
  );
}
