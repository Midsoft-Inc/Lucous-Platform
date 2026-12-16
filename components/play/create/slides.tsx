"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Copy, Play, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { PlayFrame, sfx } from "../kit";
import type { PlayProps } from "../router";
import { CreateActions, svgThumbnail, useCreation } from "./create-kit";
import { CHARACTER_LABEL, CHARACTERS, CharacterArt, PROPS, PropArt, SCENE_LABEL, SCENES, SceneBg, type CharacterKey, type PropKey, type SceneKey } from "./scenes";

type Layout = "title" | "bullets" | "picture" | "split" | "quote";
type Art = { kind: "none" } | { kind: "scene"; key: SceneKey } | { kind: "char"; key: CharacterKey } | { kind: "prop"; key: PropKey };
type Slide = { layout: Layout; title: string; body: string; art: Art };
type Theme = "sunrise" | "ocean" | "forest" | "galaxy" | "paper";
type DeckData = { theme: Theme; slides: Slide[] };

const THEMES: Record<Theme, { label: string; bg: string; bg2: string; title: string; text: string; accent: string }> = {
  sunrise: { label: "Sunrise", bg: "#FFF7ED", bg2: "#FED7AA", title: "#9A3412", text: "#431407", accent: "#F97316" },
  ocean: { label: "Ocean", bg: "#0C4A6E", bg2: "#0369A1", title: "#FFFFFF", text: "#E0F2FE", accent: "#38BDF8" },
  forest: { label: "Forest", bg: "#F0FDF4", bg2: "#BBF7D0", title: "#14532D", text: "#052E16", accent: "#16A34A" },
  galaxy: { label: "Galaxy", bg: "#1E1B4B", bg2: "#4C1D95", title: "#FDE68A", text: "#EDE9FE", accent: "#A78BFA" },
  paper: { label: "Paper", bg: "#FFFFFF", bg2: "#F1F5F9", title: "#0F172A", text: "#334155", accent: "#2563EB" },
};
const LAYOUTS: { key: Layout; label: string }[] = [
  { key: "title", label: "Title" },
  { key: "bullets", label: "Bullets" },
  { key: "picture", label: "Big picture" },
  { key: "split", label: "Text + picture" },
  { key: "quote", label: "Big fact" },
];
const SW = 1280;
const SH = 720;

const blank = (): DeckData => ({
  theme: "sunrise",
  slides: [
    { layout: "title", title: "My presentation", body: "Your name · Class", art: { kind: "char", key: "mira" } },
    { layout: "bullets", title: "What I learned", body: "First key point\nSecond key point\nThird key point", art: { kind: "none" } },
    { layout: "split", title: "An example", body: "Explain your example here, with one or two sentences.", art: { kind: "scene", key: "lab" } },
  ],
});

function wrap(text: string, max: number) {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    let line = "";
    for (const w of para.split(/\s+/)) {
      if ((line + " " + w).trim().length > max && line) {
        out.push(line);
        line = w;
      } else line = (line + " " + w).trim();
    }
    out.push(line);
  }
  return out;
}

function ArtGraphic({ art, x, y, w, h, id }: { art: Art; x: number; y: number; w: number; h: number; id: string }) {
  if (art.kind === "none") return null;
  if (art.kind === "scene")
    return (
      <g transform={`translate(${x} ${y})`}>
        <clipPath id={`${id}-clip`}>
          <rect width={w} height={h} rx="24" />
        </clipPath>
        <g clipPath={`url(#${id}-clip)`}>
          <g transform={`scale(${Math.max(w / 400, h / 300)})`}>
            <SceneBg scene={art.key} id={id} />
          </g>
        </g>
      </g>
    );
  const s = Math.min(w, h) / (art.kind === "char" ? 150 : 70);
  return <g transform={`translate(${x + w / 2} ${y + h / 2 + (art.kind === "char" ? 10 * s : 0)}) scale(${s})`}>{art.kind === "char" ? <CharacterArt kind={art.key} mood="happy" /> : <PropArt kind={art.key} />}</g>;
}

function SlideSvg({ slide, theme, id, svgRef, n }: { slide: Slide; theme: Theme; id: string; svgRef?: React.Ref<SVGSVGElement>; n?: number }) {
  const t = THEMES[theme];
  const font = "Poppins, system-ui, sans-serif";
  const titleLines = wrap(slide.title || " ", slide.layout === "title" ? 22 : 30).slice(0, 2);
  const body = (() => {
    switch (slide.layout) {
      case "title":
        return (
          <>
            {titleLines.map((l, i) => (
              <text key={i} x={slide.art.kind === "none" ? SW / 2 : 90} y={300 + i * 90 - (titleLines.length - 1) * 45} textAnchor={slide.art.kind === "none" ? "middle" : "start"} fontSize="80" fontWeight="800" fill={t.title} fontFamily={font}>
                {l}
              </text>
            ))}
            <rect x={slide.art.kind === "none" ? SW / 2 - 80 : 90} y={350 + titleLines.length * 30} width="160" height="10" rx="5" fill={t.accent} />
            <text x={slide.art.kind === "none" ? SW / 2 : 90} y={440 + titleLines.length * 30} textAnchor={slide.art.kind === "none" ? "middle" : "start"} fontSize="34" fill={t.text} fontFamily={font}>
              {slide.body.split("\n")[0]}
            </text>
            <ArtGraphic art={slide.art} x={800} y={140} w={400} h={440} id={id} />
          </>
        );
      case "quote":
        return (
          <>
            <text x="120" y="250" fontSize="220" fontWeight="900" fill={t.accent} opacity=".35" fontFamily={font}>
              &ldquo;
            </text>
            {wrap(slide.title, 26)
              .slice(0, 3)
              .map((l, i) => (
                <text key={i} x={SW / 2} y={300 + i * 80} textAnchor="middle" fontSize="64" fontWeight="800" fill={t.title} fontFamily={font}>
                  {l}
                </text>
              ))}
            <text x={SW / 2} y="590" textAnchor="middle" fontSize="32" fill={t.text} fontFamily={font}>
              {slide.body.split("\n")[0]}
            </text>
          </>
        );
      case "picture":
        return (
          <>
            <ArtGraphic art={slide.art.kind === "none" ? { kind: "scene", key: "park" } : slide.art} x={80} y={170} w={SW - 160} h={480} id={id} />
            <text x="80" y="120" fontSize="58" fontWeight="800" fill={t.title} fontFamily={font}>
              {titleLines[0]}
            </text>
          </>
        );
      default: {
        const split = slide.layout === "split" && slide.art.kind !== "none";
        const lines = slide.layout === "bullets" ? slide.body.split("\n").filter((l) => l.trim()).slice(0, 7) : wrap(slide.body, split ? 30 : 52).slice(0, 8);
        return (
          <>
            {titleLines.map((l, i) => (
              <text key={i} x="90" y={130 + i * 66} fontSize="58" fontWeight="800" fill={t.title} fontFamily={font}>
                {l}
              </text>
            ))}
            <rect x="90" y={160 + (titleLines.length - 1) * 66} width="120" height="8" rx="4" fill={t.accent} />
            {lines.map((l, i) => (
              <g key={i}>
                {slide.layout === "bullets" && <circle cx="104" cy={262 + (titleLines.length - 1) * 66 + i * 62} r="10" fill={t.accent} />}
                <text x={slide.layout === "bullets" ? 134 : 90} y={274 + (titleLines.length - 1) * 66 + i * (slide.layout === "bullets" ? 62 : 52)} fontSize={slide.layout === "bullets" ? 38 : 34} fill={t.text} fontFamily={font}>
                  {slide.layout === "bullets" ? wrap(l, split ? 28 : 50)[0] : l}
                </text>
              </g>
            ))}
            {slide.layout !== "bullets" || slide.art.kind !== "none" ? <ArtGraphic art={slide.art} x={760} y={200} w={440} h={420} id={id} /> : null}
          </>
        );
      }
    }
  })();
  return (
    <svg ref={svgRef} viewBox={`0 0 ${SW} ${SH}`} className="block h-auto w-full" role="img" aria-label={slide.title}>
      <defs>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={t.bg} />
          <stop offset="1" stopColor={t.bg2} />
        </linearGradient>
      </defs>
      <rect width={SW} height={SH} fill={`url(#${id}-bg)`} />
      <circle cx={SW - 60} cy="60" r="160" fill={t.accent} opacity=".12" />
      <circle cx="40" cy={SH - 20} r="110" fill={t.accent} opacity=".1" />
      {body}
      {n !== undefined && (
        <text x={SW - 40} y={SH - 30} textAnchor="end" fontSize="22" fill={t.text} opacity=".6" fontFamily={font}>
          {n}
        </text>
      )}
    </svg>
  );
}

export function SlideMaker({ item, creationId }: PlayProps) {
  const doc = useCreation<DeckData>("slides", creationId, blank, "My presentation");
  const { data, setData } = doc;
  const [cur, setCur] = useState(0);
  const [presenting, setPresenting] = useState<number | null>(null);
  const [artTab, setArtTab] = useState<Art["kind"]>("char");
  const firstRef = useRef<SVGSVGElement>(null);
  const i = Math.min(cur, data.slides.length - 1);
  const slide = data.slides[i];

  const setSlide = (patch: Partial<Slide>) => setData((d) => ({ ...d, slides: d.slides.map((s, k) => (k === i ? { ...s, ...patch } : s)) }));
  const mutate = (fn: (s: Slide[]) => Slide[], next: number) => {
    setData((d) => ({ ...d, slides: fn(d.slides) }));
    setCur(next);
  };

  const save = async () => doc.save(await svgThumbnail(firstRef.current, 360));

  return (
    <PlayFrame
      item={item}
      dark={false}
      actions={
        <CreateActions
          kind="slides"
          title={doc.title}
          onTitle={doc.setTitle}
          onSave={() => void save()}
          saving={doc.saving}
          dirty={doc.dirty}
          onOpen={(id) => {
            setCur(0);
            void doc.open(id);
          }}
          onNew={() => {
            setCur(0);
            doc.reset();
          }}
          currentId={doc.id}
          extra={
            <button type="button" onClick={() => setPresenting(i)} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-ink px-3 text-sm font-semibold text-ink-fg">
              <Play className="size-4" /> <span className="hidden sm:inline">Present</span>
            </button>
          }
        />
      }
    >
      <div className="mx-auto grid w-full max-w-[1500px] flex-1 gap-3 p-3 lg:grid-cols-[180px_minmax(0,1fr)_300px]">
        {/* Slide list */}
        <aside className="order-2 flex gap-2 overflow-x-auto rounded-3xl border border-border bg-surface p-2 shadow-card lg:order-1 lg:flex-col lg:overflow-y-auto">
          {data.slides.map((s, k) => (
            <button key={k} type="button" onClick={() => setCur(k)} className={cn("relative w-36 shrink-0 overflow-hidden rounded-xl ring-2 transition lg:w-full", k === i ? "ring-primary" : "ring-border hover:ring-primary/40")} aria-label={`Slide ${k + 1}`}>
              <SlideSvg slide={s} theme={data.theme} id={`list-${k}`} svgRef={k === 0 ? firstRef : undefined} />
              <span className="absolute left-1.5 top-1.5 rounded-md bg-black/60 px-1.5 text-[10px] font-bold text-white">{k + 1}</span>
            </button>
          ))}
          <button type="button" disabled={data.slides.length >= 30} onClick={() => mutate((s) => [...s.slice(0, i + 1), { layout: "bullets", title: "New slide", body: "Point one\nPoint two", art: { kind: "none" } }, ...s.slice(i + 1)], i + 1)} className="flex w-36 shrink-0 items-center justify-center gap-1 rounded-xl border-2 border-dashed border-border py-4 text-xs font-semibold text-muted hover:border-primary/40 hover:text-primary disabled:opacity-40 lg:w-full">
            <Plus className="size-4" /> Slide
          </button>
        </aside>

        {/* Preview */}
        <section className="order-1 flex min-w-0 flex-col gap-2 lg:order-2">
          <div className="overflow-hidden rounded-2xl shadow-lift ring-1 ring-border">
            <SlideSvg slide={slide} theme={data.theme} id="main" n={i + 1} />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {[
              { icon: ArrowUp, label: "Move up", off: i === 0, fn: () => mutate((s) => { const a = [...s]; [a[i - 1], a[i]] = [a[i], a[i - 1]]; return a; }, i - 1) },
              { icon: ArrowDown, label: "Move down", off: i === data.slides.length - 1, fn: () => mutate((s) => { const a = [...s]; [a[i + 1], a[i]] = [a[i], a[i + 1]]; return a; }, i + 1) },
              { icon: Copy, label: "Duplicate", off: data.slides.length >= 30, fn: () => mutate((s) => [...s.slice(0, i + 1), { ...s[i] }, ...s.slice(i + 1)], i + 1) },
              { icon: Trash2, label: "Delete", off: data.slides.length <= 1, fn: () => mutate((s) => s.filter((_, k) => k !== i), Math.max(0, i - 1)) },
            ].map((b) => (
              <button key={b.label} type="button" onClick={b.fn} disabled={b.off} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold hover:bg-surface-2 disabled:opacity-40">
                <b.icon className="size-4" /> {b.label}
              </button>
            ))}
          </div>
        </section>

        {/* Properties */}
        <aside className="order-3 space-y-4 rounded-3xl border border-border bg-surface p-4 shadow-card">
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Theme (all slides)</p>
            <div className="grid grid-cols-5 gap-1.5">
              {(Object.keys(THEMES) as Theme[]).map((k) => (
                <button key={k} type="button" onClick={() => setData((d) => ({ ...d, theme: k }))} title={THEMES[k].label} aria-label={THEMES[k].label} className={cn("aspect-square rounded-xl ring-2 ring-offset-2 ring-offset-surface", data.theme === k ? "ring-primary" : "ring-transparent")} style={{ background: `linear-gradient(135deg, ${THEMES[k].bg}, ${THEMES[k].bg2})`, boxShadow: `inset 0 -8px 0 ${THEMES[k].accent}` }} />
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Layout</p>
            <div className="flex flex-wrap gap-1.5">
              {LAYOUTS.map((l) => (
                <button key={l.key} type="button" onClick={() => setSlide({ layout: l.key })} className={cn("rounded-lg px-2.5 py-1.5 text-xs font-semibold", slide.layout === l.key ? "bg-primary text-primary-fg" : "bg-surface-2")}>
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">{slide.layout === "quote" ? "Big fact" : "Title"}</span>
            <input value={slide.title} onChange={(e) => setSlide({ title: e.target.value.slice(0, 90) })} className="mt-1 h-10 w-full rounded-xl border border-border bg-surface-2 px-3 text-sm font-semibold" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-wide text-muted">{slide.layout === "bullets" ? "Bullet points (one per line)" : slide.layout === "title" ? "Subtitle" : slide.layout === "quote" ? "Source" : "Text"}</span>
            <textarea value={slide.body} onChange={(e) => setSlide({ body: e.target.value.slice(0, 500) })} rows={5} className="mt-1 w-full rounded-xl border border-border bg-surface-2 p-3 text-sm" />
          </label>
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-muted">Picture</p>
            <div className="mb-2 flex gap-1">
              {(["none", "char", "scene", "prop"] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setArtTab(k);
                    if (k === "none") setSlide({ art: { kind: "none" } });
                  }}
                  className={cn("flex-1 rounded-lg py-1.5 text-[11px] font-semibold", artTab === k ? "bg-primary text-primary-fg" : "bg-surface-2")}
                >
                  {k === "none" ? "None" : k === "char" ? "People" : k === "scene" ? "Scenes" : "Objects"}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {artTab === "char" &&
                CHARACTERS.map((c) => (
                  <button key={c} type="button" title={CHARACTER_LABEL[c]} onClick={() => setSlide({ art: { kind: "char", key: c } })} className={cn("rounded-lg bg-surface-2 ring-2", slide.art.kind === "char" && slide.art.key === c ? "ring-primary" : "ring-transparent")}>
                    <svg viewBox="-60 -80 120 150" className="block w-full" aria-hidden>
                      <CharacterArt kind={c} mood="happy" />
                    </svg>
                  </button>
                ))}
              {artTab === "scene" &&
                SCENES.map((s) => (
                  <button key={s} type="button" title={SCENE_LABEL[s]} onClick={() => setSlide({ art: { kind: "scene", key: s } })} className={cn("overflow-hidden rounded-lg ring-2", slide.art.kind === "scene" && slide.art.key === s ? "ring-primary" : "ring-transparent")}>
                    <svg viewBox="0 0 400 300" className="block w-full" aria-hidden>
                      <SceneBg scene={s} id={`sp-${s}`} />
                    </svg>
                  </button>
                ))}
              {artTab === "prop" &&
                PROPS.map((p) => (
                  <button key={p} type="button" title={p} onClick={() => setSlide({ art: { kind: "prop", key: p } })} className={cn("rounded-lg bg-surface-2 p-1 ring-2", slide.art.kind === "prop" && slide.art.key === p ? "ring-primary" : "ring-transparent")}>
                    <svg viewBox="-36 -36 72 72" className="block w-full" aria-hidden>
                      <PropArt kind={p} />
                    </svg>
                  </button>
                ))}
            </div>
          </div>
        </aside>
      </div>

      <AnimatePresence>{presenting !== null && <Presenter deck={data} start={presenting} onClose={() => setPresenting(null)} />}</AnimatePresence>
    </PlayFrame>
  );
}

function Presenter({ deck, start, onClose }: { deck: DeckData; start: number; onClose: () => void }) {
  const [k, setK] = useState(start);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    void ref.current?.requestFullscreen?.().catch(() => undefined);
    const onKey = (e: KeyboardEvent) => {
      if (["ArrowRight", " ", "PageDown"].includes(e.key)) setK((v) => Math.min(deck.slides.length - 1, v + 1));
      if (["ArrowLeft", "PageUp"].includes(e.key)) setK((v) => Math.max(0, v - 1));
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, [deck.slides.length, onClose]);
  useEffect(() => sfx("whoosh"), [k]);
  return (
    <motion.div ref={ref} className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-modal="true" aria-label="Presentation">
      <AnimatePresence mode="wait">
        <motion.div key={k} className="w-full max-w-[177.78vh]" initial={{ opacity: 0, x: 60 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ duration: 0.3 }} onClick={() => setK((v) => Math.min(deck.slides.length - 1, v + 1))}>
          <SlideSvg slide={deck.slides[k]} theme={deck.theme} id={`pres-${k}`} n={k + 1} />
        </motion.div>
      </AnimatePresence>
      <div className="absolute bottom-4 flex items-center gap-2 rounded-full bg-white/10 px-2 py-1.5 text-white opacity-60 backdrop-blur transition hover:opacity-100">
        <button type="button" onClick={() => setK((v) => Math.max(0, v - 1))} className="inline-flex size-9 items-center justify-center rounded-full hover:bg-white/20" aria-label="Previous slide">
          <ChevronLeft className="size-5" />
        </button>
        <span className="text-sm font-semibold tabular-nums">
          {k + 1} / {deck.slides.length}
        </span>
        <button type="button" onClick={() => setK((v) => Math.min(deck.slides.length - 1, v + 1))} className="inline-flex size-9 items-center justify-center rounded-full hover:bg-white/20" aria-label="Next slide">
          <ChevronRight className="size-5" />
        </button>
        <button type="button" onClick={onClose} className="inline-flex size-9 items-center justify-center rounded-full hover:bg-white/20" aria-label="Exit presentation">
          <X className="size-5" />
        </button>
      </div>
    </motion.div>
  );
}
