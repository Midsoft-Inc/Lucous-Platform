"use client";

import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, ChevronLeft, ChevronRight, Lightbulb, Pencil, Plus, Shuffle, Trash2, Volume2, X } from "lucide-react";
import { pickOne } from "@/lib/play/questions";
import { cn } from "@/lib/utils";
import { PlayFrame, sfx, speakText } from "../kit";
import type { PlayProps } from "../router";
import { CreateActions, svgThumbnail, useCreation } from "./create-kit";
import { CHARACTER_LABEL, CHARACTERS, CharacterArt, MOODS, SCENE_LABEL, SCENES, SceneBg, type CharacterKey, type Mood, type SceneKey } from "./scenes";

type Page = { text: string; scene: SceneKey; character: CharacterKey | "none"; mood: Mood };
type StoryData = { author: string; cover: string; pages: Page[] };
const COVERS = ["#EA580C", "#2563EB", "#7C3AED", "#16A34A", "#DB2777", "#0F766E"];
const blank = (): StoryData => ({ author: "", cover: COVERS[0], pages: [{ text: "", scene: "forest", character: "mira", mood: "happy" }] });

const PROMPTS = [
  "A robot wakes up in your classroom and can only speak in maths riddles.",
  "You find a door at the bottom of the school garden that wasn't there yesterday.",
  "A shy dinosaur wants to join the school football team.",
  "The Moon goes missing for one night. Who took it?",
  "Your pet owl has started giving science lessons.",
  "You shrink to the size of an ant during a science experiment.",
  "A letter arrives from yourself, written 20 years in the future.",
  "The castle library has a book that writes itself as you read.",
];
const STARTERS = ["Once upon a time,", "Nobody believed me when I said", "It all started on a rainy Tuesday,", "The strangest thing happened at school today.", "Suddenly,", "Just then,", "In the end,"];
const MAX_PAGES = 20;

function Illustration({ page, id }: { page: Page; id: string }) {
  return (
    <>
      <SceneBg scene={page.scene} id={id} />
      {page.character !== "none" && (
        <g transform="translate(200 210) scale(1.15)">
          <CharacterArt kind={page.character} mood={page.mood} />
        </g>
      )}
    </>
  );
}

export function StoryWriter({ item, creationId }: PlayProps) {
  const doc = useCreation<StoryData>("story", creationId, blank, "My story");
  const { data, setData } = doc;
  const [current, setCurrent] = useState(0);
  const [reading, setReading] = useState(false);
  const [prompt, setPrompt] = useState(() => pickOne(PROMPTS));
  const coverRef = useRef<SVGSVGElement>(null);
  const page = data.pages[Math.min(current, data.pages.length - 1)];
  const words = useMemo(() => data.pages.reduce((n, p) => n + (p.text.trim() ? p.text.trim().split(/\s+/).length : 0), 0), [data.pages]);

  const setPage = (patch: Partial<Page>) => setData((d) => ({ ...d, pages: d.pages.map((p, i) => (i === current ? { ...p, ...patch } : p)) }));
  const addPage = () => {
    if (data.pages.length >= MAX_PAGES) return;
    sfx("flip");
    setData((d) => ({ ...d, pages: [...d.pages.slice(0, current + 1), { ...page, text: "" }, ...d.pages.slice(current + 1)] }));
    setCurrent(current + 1);
  };
  const removePage = () => {
    if (data.pages.length <= 1) return;
    setData((d) => ({ ...d, pages: d.pages.filter((_, i) => i !== current) }));
    setCurrent(Math.max(0, current - 1));
  };

  const save = async () => doc.save(await svgThumbnail(coverRef.current, 300));

  return (
    <PlayFrame
      item={item}
      dark={false}
      actions={
        <CreateActions
          kind="story"
          title={doc.title}
          onTitle={doc.setTitle}
          onSave={() => void save()}
          saving={doc.saving}
          dirty={doc.dirty}
          onOpen={(id) => {
            setCurrent(0);
            void doc.open(id);
          }}
          onNew={() => {
            setCurrent(0);
            doc.reset();
          }}
          currentId={doc.id}
          extra={
            <button type="button" onClick={() => setReading(true)} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold hover:bg-surface-2">
              <BookOpen className="size-4" /> <span className="hidden sm:inline">Read</span>
            </button>
          }
        />
      }
    >
      <div className="mx-auto grid w-full max-w-[1400px] flex-1 gap-3 p-3 lg:grid-cols-[220px_minmax(0,1fr)_280px]">
        {/* Pages */}
        <aside className="order-2 rounded-3xl border border-border bg-surface p-3 shadow-card lg:order-1">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Cover</p>
          <svg ref={coverRef} viewBox="0 0 300 400" className="w-full rounded-xl shadow-soft" aria-label="Book cover">
            <rect width="300" height="400" rx="10" fill={data.cover} />
            <rect x="0" y="0" width="22" height="400" fill="#000" opacity=".15" />
            <g transform="translate(40 60) scale(0.55)">
              <rect width="400" height="300" rx="16" fill="#fff" />
              <Illustration page={data.pages[0]} id="cover" />
            </g>
            <text x="160" y="270" textAnchor="middle" fontSize="24" fontWeight="800" fill="#fff" fontFamily="Poppins, system-ui, sans-serif">
              {(doc.title || "My story").slice(0, 20)}
            </text>
            {doc.title.length > 20 && (
              <text x="160" y="298" textAnchor="middle" fontSize="20" fontWeight="800" fill="#fff" fontFamily="Poppins, system-ui, sans-serif">
                {doc.title.slice(20, 40)}
              </text>
            )}
            <text x="160" y="350" textAnchor="middle" fontSize="15" fill="#fff" opacity=".85" fontFamily="Poppins, system-ui, sans-serif">
              {data.author ? `by ${data.author}` : ""}
            </text>
          </svg>
          <div className="mt-2 flex gap-1">
            {COVERS.map((c) => (
              <button key={c} type="button" onClick={() => setData((d) => ({ ...d, cover: c }))} className={cn("size-6 rounded-full ring-2 ring-offset-1 ring-offset-surface", data.cover === c ? "ring-primary" : "ring-transparent")} style={{ background: c }} aria-label={`Cover colour ${c}`} />
            ))}
          </div>
          <input value={data.author} onChange={(e) => setData((d) => ({ ...d, author: e.target.value.slice(0, 60) }))} placeholder="Author name" aria-label="Author" className="mt-2 h-9 w-full rounded-xl border border-border bg-surface-2 px-3 text-sm" />
          <p className="mb-2 mt-4 text-xs font-semibold uppercase tracking-wide text-muted">Pages</p>
          <ol className="grid grid-cols-4 gap-1.5 lg:grid-cols-2">
            {data.pages.map((p, i) => (
              <li key={i}>
                <button type="button" onClick={() => setCurrent(i)} className={cn("w-full overflow-hidden rounded-lg ring-2 transition", i === current ? "ring-primary" : "ring-transparent hover:ring-primary/40")} aria-label={`Page ${i + 1}`}>
                  <svg viewBox="0 0 400 300" className="block w-full" aria-hidden>
                    <Illustration page={p} id={`pg-${i}`} />
                  </svg>
                  <span className="block bg-surface-2 text-[10px] font-semibold">{i + 1}</span>
                </button>
              </li>
            ))}
          </ol>
          <button type="button" onClick={addPage} disabled={data.pages.length >= MAX_PAGES} className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-border py-2 text-xs font-semibold text-muted hover:border-primary/40 hover:text-primary disabled:opacity-40">
            <Plus className="size-3.5" /> Add page
          </button>
        </aside>

        {/* Page editor */}
        <section className="order-1 flex min-w-0 flex-col gap-3 lg:order-2">
          <div className="overflow-hidden rounded-3xl border border-border bg-surface shadow-card">
            <svg viewBox="0 0 400 300" className="block w-full" aria-label={`Illustration: ${SCENE_LABEL[page.scene]}`}>
              <Illustration page={page} id="main" />
            </svg>
            <div className="p-4">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-semibold">
                  Page {current + 1} of {data.pages.length}
                </p>
                <div className="flex gap-1">
                  <button type="button" onClick={() => speakText(page.text)} disabled={!page.text.trim()} className="inline-flex size-8 items-center justify-center rounded-lg hover:bg-surface-2 disabled:opacity-40" aria-label="Read this page aloud">
                    <Volume2 className="size-4" />
                  </button>
                  <button type="button" onClick={removePage} disabled={data.pages.length <= 1} className="inline-flex size-8 items-center justify-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger disabled:opacity-40" aria-label="Delete page">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>
              <textarea
                value={page.text}
                onChange={(e) => setPage({ text: e.target.value.slice(0, 1500) })}
                rows={6}
                placeholder="Write what happens on this page…"
                className="w-full resize-none rounded-2xl border border-border bg-surface-2 p-4 text-[17px] leading-relaxed outline-none focus:border-primary/50 focus:bg-surface"
                style={{ fontFamily: "var(--font-hindi), var(--font-sans)" }}
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                {STARTERS.map((s) => (
                  <button key={s} type="button" onClick={() => setPage({ text: `${page.text}${page.text && !page.text.endsWith(" ") ? " " : ""}${s} ` })} className="rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary-soft/70">
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-between">
            <button type="button" onClick={() => setCurrent(Math.max(0, current - 1))} disabled={current === 0} className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-surface px-4 text-sm font-semibold disabled:opacity-40">
              <ChevronLeft className="size-4" /> Previous
            </button>
            {current === data.pages.length - 1 ? (
              <button type="button" onClick={addPage} disabled={data.pages.length >= MAX_PAGES} className="inline-flex h-10 items-center gap-1 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-fg disabled:opacity-40">
                <Plus className="size-4" /> New page
              </button>
            ) : (
              <button type="button" onClick={() => setCurrent(current + 1)} className="inline-flex h-10 items-center gap-1 rounded-xl border border-border bg-surface px-4 text-sm font-semibold">
                Next <ChevronRight className="size-4" />
              </button>
            )}
          </div>
        </section>

        {/* Picture + ideas */}
        <aside className="order-3 space-y-3">
          <div className="rounded-3xl border border-border bg-surface p-3 shadow-card">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Scene</p>
            <div className="grid grid-cols-4 gap-1.5">
              {SCENES.map((s) => (
                <button key={s} type="button" onClick={() => setPage({ scene: s })} title={SCENE_LABEL[s]} className={cn("overflow-hidden rounded-lg ring-2", page.scene === s ? "ring-primary" : "ring-transparent hover:ring-primary/40")}>
                  <svg viewBox="0 0 400 300" className="block w-full" aria-hidden>
                    <SceneBg scene={s} id={`ss-${s}`} />
                  </svg>
                </button>
              ))}
            </div>
            <p className="mb-2 mt-3 text-xs font-semibold uppercase tracking-wide text-muted">Character</p>
            <div className="grid grid-cols-5 gap-1.5">
              <button type="button" onClick={() => setPage({ character: "none" })} className={cn("flex aspect-square items-center justify-center rounded-lg bg-surface-2 ring-2", page.character === "none" ? "ring-primary" : "ring-transparent")} aria-label="No character">
                <X className="size-4 text-muted" />
              </button>
              {CHARACTERS.map((c) => (
                <button key={c} type="button" onClick={() => setPage({ character: c })} title={CHARACTER_LABEL[c]} className={cn("rounded-lg bg-surface-2 ring-2", page.character === c ? "ring-primary" : "ring-transparent hover:ring-primary/40")}>
                  <svg viewBox="-60 -80 120 150" className="block w-full" aria-hidden>
                    <CharacterArt kind={c} mood="happy" />
                  </svg>
                </button>
              ))}
            </div>
            {page.character !== "none" && (
              <div className="mt-2 flex flex-wrap gap-1">
                {MOODS.map((m) => (
                  <button key={m} type="button" onClick={() => setPage({ mood: m })} className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize", page.mood === m ? "bg-primary text-primary-fg" : "bg-surface-2")}>
                    {m}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="rounded-3xl border border-border bg-gradient-to-br from-amber-50 to-orange-50 p-4 text-slate-800 shadow-card dark:from-amber-950/30 dark:to-orange-950/20 dark:text-text">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              <Lightbulb className="size-4" /> Story idea
            </p>
            <p className="mt-2 text-sm font-medium leading-relaxed">{prompt}</p>
            <button type="button" onClick={() => setPrompt(pickOne(PROMPTS.filter((p) => p !== prompt)))} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
              <Shuffle className="size-3.5" /> Another idea
            </button>
          </div>
          <div className="rounded-3xl border border-border bg-surface p-4 text-sm shadow-card">
            <p className="font-semibold">Writer&apos;s checklist</p>
            <ul className="mt-2 space-y-1.5 text-muted">
              {[
                ["A beginning that introduces the character", data.pages.length >= 1 && data.pages[0].text.trim().length > 20],
                ["A problem or adventure in the middle", data.pages.length >= 3],
                ["An ending that solves the problem", data.pages.length >= 4 && data.pages[data.pages.length - 1].text.trim().length > 20],
                ["At least 100 words", words >= 100],
              ].map(([label, ok]) => (
                <li key={String(label)} className={cn("flex items-start gap-2", ok && "text-success")}>
                  <span className={cn("mt-1 size-3 shrink-0 rounded-full border-2", ok ? "border-success bg-success" : "border-border")} /> {label}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted">{words} words</p>
          </div>
        </aside>
      </div>

      <AnimatePresence>{reading && <Reader title={doc.title} data={data} onClose={() => setReading(false)} onEdit={(i) => { setCurrent(i); setReading(false); }} />}</AnimatePresence>
    </PlayFrame>
  );
}

function Reader({ title, data, onClose, onEdit }: { title: string; data: StoryData; onClose: () => void; onEdit: (i: number) => void }) {
  const [i, setI] = useState(-1); // -1 = cover
  const [dir, setDir] = useState(1);
  const go = (n: number) => {
    if (n < -1 || n >= data.pages.length) return;
    sfx("flip");
    setDir(n > i ? 1 : -1);
    setI(n);
  };
  return (
    <motion.div className="fixed inset-0 z-50 flex flex-col bg-[#1C1917]/95 p-4 text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Read the story" onKeyDown={(e) => (e.key === "ArrowRight" ? go(i + 1) : e.key === "ArrowLeft" ? go(i - 1) : e.key === "Escape" && onClose())} tabIndex={-1}>
      <div className="flex items-center justify-between">
        <p className="font-semibold">{title}</p>
        <button type="button" onClick={onClose} className="inline-flex size-10 items-center justify-center rounded-xl bg-white/10 hover:bg-white/20" aria-label="Close" autoFocus>
          <X className="size-5" />
        </button>
      </div>
      <div className="flex flex-1 items-center justify-center gap-3 [perspective:1600px]">
        <button type="button" onClick={() => go(i - 1)} disabled={i < 0} className="hidden size-12 items-center justify-center rounded-full bg-white/10 disabled:opacity-30 sm:inline-flex" aria-label="Previous page">
          <ChevronLeft />
        </button>
        <AnimatePresence mode="wait" custom={dir}>
          <motion.div key={i} custom={dir} initial={{ rotateY: dir * 70, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} exit={{ rotateY: -dir * 70, opacity: 0 }} transition={{ duration: 0.35 }} className="w-full max-w-4xl overflow-hidden rounded-2xl bg-[#FFFBF5] text-slate-900 shadow-2xl">
            {i < 0 ? (
              <div className="flex flex-col items-center justify-center gap-4 p-10 text-center text-white" style={{ background: data.cover, minHeight: 420 }}>
                <svg viewBox="0 0 400 300" className="w-full max-w-sm rounded-xl shadow-xl" aria-hidden>
                  <Illustration page={data.pages[0]} id="read-cover" />
                </svg>
                <h2 className="text-3xl font-bold">{title}</h2>
                {data.author && <p className="text-white/80">by {data.author}</p>}
              </div>
            ) : (
              <div className="grid md:grid-cols-2">
                <svg viewBox="0 0 400 300" className="block w-full" aria-hidden>
                  <Illustration page={data.pages[i]} id={`read-${i}`} />
                </svg>
                <div className="flex flex-col p-6">
                  <p className="flex-1 whitespace-pre-wrap text-lg leading-relaxed" style={{ fontFamily: "var(--font-hindi), var(--font-sans)" }}>
                    {data.pages[i].text || <span className="italic text-slate-400">This page is empty.</span>}
                  </p>
                  <div className="mt-4 flex items-center justify-between text-sm text-slate-500">
                    <span>{i + 1}</span>
                    <span className="flex gap-1">
                      <button type="button" onClick={() => speakText(data.pages[i].text)} className="inline-flex size-9 items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200" aria-label="Read aloud">
                        <Volume2 className="size-4" />
                      </button>
                      <button type="button" onClick={() => onEdit(i)} className="inline-flex size-9 items-center justify-center rounded-full bg-slate-100 hover:bg-slate-200" aria-label="Edit this page">
                        <Pencil className="size-4" />
                      </button>
                    </span>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        <button type="button" onClick={() => go(i + 1)} disabled={i >= data.pages.length - 1} className="hidden size-12 items-center justify-center rounded-full bg-white/10 disabled:opacity-30 sm:inline-flex" aria-label="Next page">
          <ChevronRight />
        </button>
      </div>
      <div className="flex justify-center gap-3 sm:hidden">
        <button type="button" onClick={() => go(i - 1)} disabled={i < 0} className="h-11 flex-1 rounded-xl bg-white/10 font-semibold disabled:opacity-30">
          Back
        </button>
        <button type="button" onClick={() => go(i + 1)} disabled={i >= data.pages.length - 1} className="h-11 flex-1 rounded-xl bg-white font-semibold text-slate-900 disabled:opacity-30">
          Next
        </button>
      </div>
    </motion.div>
  );
}
