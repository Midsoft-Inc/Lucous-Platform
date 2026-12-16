"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Thumb } from "./thumbs";

export type HubCard = {
  key: string;
  href: string;
  title: string;
  blurb: string;
  tags: string[];
  from: string;
  to: string;
  /** Illustration family for the thumbnail (see thumbs.tsx). */
  art: string;
  subject?: string;
  grade?: number;
  /** Small label on the card art, e.g. "Game" or "Simulation". */
  badge?: string;
  best: number;
  plays: number;
  xp: number;
};
export type HubSection = { key: string; title: string; description: string; cards: HubCard[]; big?: boolean };

/** The class's Play Zone: section filter, search, and the activity cards. */
export function PlayHub({ sections }: { sections: HubSection[] }) {
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();

  const shown = useMemo(
    () =>
      sections
        .filter((s) => filter === "all" || s.key === filter)
        .map((s) => ({ ...s, cards: q ? s.cards.filter((c) => `${c.title} ${c.blurb} ${c.tags.join(" ")}`.toLowerCase().includes(q)) : s.cards }))
        .filter((s) => s.cards.length),
    [sections, filter, q],
  );

  return (
    <>
      <div className="sticky top-16 z-20 -mx-4 mb-6 flex flex-col gap-3 border-b border-border bg-bg/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border sm:px-3 lg:flex-row lg:items-center">
        <div className="flex gap-1.5 overflow-x-auto scrollbar-thin" role="tablist" aria-label="Activity type">
          {[{ key: "all", title: "All", count: sections.reduce((n, s) => n + s.cards.length, 0) }, ...sections.map((s) => ({ key: s.key, title: s.title, count: s.cards.length }))].map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={filter === t.key}
              onClick={() => setFilter(t.key)}
              className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition", filter === t.key ? "bg-primary text-primary-fg shadow-soft" : "bg-surface text-muted ring-1 ring-border hover:text-text")}
            >
              {t.title}
              <span className={cn("rounded-full px-1.5 text-[11px]", filter === t.key ? "bg-white/25" : "bg-surface-2")}>{t.count}</span>
            </button>
          ))}
        </div>
        <label className="relative lg:ml-auto lg:w-64">
          <span className="sr-only">Search activities</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search games, labs, topics…" className="h-10 w-full rounded-full border border-border bg-surface pl-9 pr-3 text-sm outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20" />
        </label>
      </div>

      {shown.length === 0 && <p className="py-16 text-center text-sm text-muted">Nothing matches &ldquo;{query}&rdquo;.</p>}

      {shown.map((section) => (
        <section key={section.key} className="mb-10" aria-labelledby={`play-${section.key}`}>
          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <h2 id={`play-${section.key}`} className="text-xl font-bold tracking-tight">
                {section.title} <span className="text-base font-semibold text-muted">({section.cards.length})</span>
              </h2>
              <p className="mt-0.5 text-sm text-muted">{section.description}</p>
            </div>
          </div>
          <div className={section.big ? "grid gap-4 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"}>
            {section.cards.map((c) => (
              <Card key={c.key} card={c} big={section.big} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}

function Card({ card, big }: { card: HubCard; big?: boolean }) {
  return (
    <Link
      href={card.href}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/60"
    >
      <div className={cn("relative overflow-hidden", big ? "aspect-[16/8]" : "aspect-[16/9]")} style={{ background: `linear-gradient(135deg, ${card.from}, ${card.to})` }}>
        <Thumb spec={{ art: card.art, seed: card.key, from: card.from, to: card.to, subject: card.subject, grade: card.grade }} className="absolute inset-0 size-full transition-transform duration-500 ease-out group-hover:scale-[1.06]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/20 to-transparent" />
        <div className="absolute left-3 top-3 flex flex-wrap gap-1 pr-6">
          {card.badge && <span className="rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold text-slate-900 shadow-sm">{card.badge}</span>}
          {card.tags.slice(0, 2).map((t) => (
            <span key={t} className="rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-semibold text-white backdrop-blur">
              {t}
            </span>
          ))}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className={cn("font-bold", big ? "text-lg" : "text-[15px]")}>{card.title}</h3>
        <p className="mt-1 line-clamp-2 flex-1 text-[13px] leading-relaxed text-muted">{card.blurb}</p>
        <div className="mt-3 flex items-center justify-between text-xs">
          <span className="text-muted">{card.plays > 0 ? `Best ${Math.round(card.best)}% · ${card.plays} round${card.plays === 1 ? "" : "s"}` : card.xp > 0 ? `Up to ${card.xp} XP a day` : "Create & save"}</span>
          <span className="font-semibold text-primary transition-transform group-hover:translate-x-0.5">{card.xp > 0 ? "Play →" : "Open →"}</span>
        </div>
      </div>
    </Link>
  );
}
