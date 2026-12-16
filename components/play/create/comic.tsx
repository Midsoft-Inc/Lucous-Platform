"use client";

import { useCallback, useRef, useState } from "react";
import { ArrowUpToLine, Download, FlipHorizontal, Minus, Plus, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { PlayFrame, sfx } from "../kit";
import type { PlayProps } from "../router";
import { CreateActions, exportSvgPng, safeFileName, svgThumbnail, useCreation } from "./create-kit";
import { CHARACTER_LABEL, CHARACTERS, CharacterArt, MOODS, PROPS, PropArt, SCENE_LABEL, SCENES, SceneBg, type CharacterKey, type Mood, type PropKey, type SceneKey } from "./scenes";

type BubbleKind = "speech" | "thought" | "shout" | "caption";
type Item =
  | { id: string; type: "char"; kind: CharacterKey; mood: Mood; x: number; y: number; s: number; flip: boolean }
  | { id: string; type: "prop"; kind: PropKey; x: number; y: number; s: number; flip: boolean }
  | { id: string; type: "bubble"; kind: BubbleKind; text: string; x: number; y: number; s: number; flip: boolean };
type Panel = { scene: SceneKey; items: Item[] };
type ComicData = { layout: 1 | 2 | 3 | 4; panels: Panel[] };

const LAYOUTS: { n: ComicData["layout"]; label: string }[] = [
  { n: 1, label: "1 panel" },
  { n: 2, label: "2 panels" },
  { n: 3, label: "3 panels" },
  { n: 4, label: "4 panels" },
];

const uid = () => Math.random().toString(36).slice(2, 9);
const starter = (): ComicData => ({
  layout: 2,
  panels: [
    { scene: "park", items: [{ id: uid(), type: "char", kind: "mira", mood: "happy", x: 120, y: 200, s: 1, flip: false }, { id: uid(), type: "bubble", kind: "speech", text: "Hi! Want to see something cool?", x: 210, y: 70, s: 1, flip: false }] },
    { scene: "lab", items: [{ id: uid(), type: "char", kind: "owl", mood: "thinking", x: 260, y: 200, s: 1, flip: true }, { id: uid(), type: "bubble", kind: "thought", text: "Hmm... let's experiment!", x: 140, y: 70, s: 1, flip: false }] },
    { scene: "space", items: [] },
    { scene: "beach", items: [] },
  ],
});

function wrap(text: string, max = 18) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > max && line) {
      lines.push(line);
      line = w;
    } else line = (line + " " + w).trim();
  }
  if (line) lines.push(line);
  return lines.slice(0, 5);
}

function Bubble({ kind, text, flip }: { kind: BubbleKind; text: string; flip: boolean }) {
  const lines = wrap(text || "...");
  const w = Math.max(70, Math.max(...lines.map((l) => l.length)) * 7.6 + 26);
  const h = lines.length * 16 + 20;
  const tailX = flip ? w * 0.25 : -w * 0.25;
  const body = (() => {
    switch (kind) {
      case "caption":
        return <rect x={-w / 2} y={-h / 2} width={w} height={h} fill="#FEF08A" stroke="#1E293B" strokeWidth="2.5" />;
      case "thought":
        return (
          <g>
            <ellipse rx={w / 2 + 6} ry={h / 2 + 6} fill="#fff" stroke="#1E293B" strokeWidth="2.5" strokeDasharray="10 3" />
            <circle cx={tailX} cy={h / 2 + 14} r="6" fill="#fff" stroke="#1E293B" strokeWidth="2" />
            <circle cx={tailX * 1.3} cy={h / 2 + 26} r="3.5" fill="#fff" stroke="#1E293B" strokeWidth="2" />
          </g>
        );
      case "shout": {
        const pts: string[] = [];
        for (let i = 0; i < 18; i++) {
          const a = (i / 18) * Math.PI * 2;
          const r = i % 2 ? 1 : 1.22;
          pts.push(`${(Math.cos(a) * (w / 2 + 8) * r).toFixed(1)},${(Math.sin(a) * (h / 2 + 8) * r).toFixed(1)}`);
        }
        return <polygon points={pts.join(" ")} fill="#FDE047" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />;
      }
      default:
        return (
          <g>
            <path d={`M${tailX - 8} ${h / 2 - 2} L${tailX * 1.5} ${h / 2 + 22} L${tailX + 10} ${h / 2 - 2}`} fill="#fff" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
            <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2.2} fill="#fff" stroke="#1E293B" strokeWidth="2.5" />
            <rect x={tailX - 7} y={h / 2 - 5} width="16" height="6" fill="#fff" />
          </g>
        );
    }
  })();
  return (
    <g>
      {body}
      {lines.map((l, i) => (
        <text key={i} x="0" y={-((lines.length - 1) * 16) / 2 + i * 16 + 5} textAnchor="middle" fontSize="13" fontWeight={kind === "shout" ? 900 : 700} fontFamily="Poppins, system-ui, sans-serif" fill="#1E293B">
          {kind === "shout" ? l.toUpperCase() : l}
        </text>
      ))}
    </g>
  );
}

function ItemArt({ item }: { item: Item }) {
  const flipChar = item.type !== "bubble" && item.flip;
  return (
    <g transform={`translate(${item.x} ${item.y}) scale(${(flipChar ? -1 : 1) * item.s} ${item.s})`}>
      {item.type === "char" ? <CharacterArt kind={item.kind} mood={item.mood} /> : item.type === "prop" ? <PropArt kind={item.kind} /> : <Bubble kind={item.kind} text={item.text} flip={item.flip} />}
    </g>
  );
}

function PanelContent({ panel, id }: { panel: Panel; id: string }) {
  return (
    <>
      <SceneBg scene={panel.scene} id={id} />
      {panel.items.map((it) => (
        <ItemArt key={it.id} item={it} />
      ))}
    </>
  );
}

/** Panel positions on the exported page (820 units wide). */
function pagePositions(layout: number) {
  const pw = 400;
  const ph = 300;
  const gap = 20;
  return Array.from({ length: layout }, (_, i) => {
    // One panel and the third of three are centred; the rest sit two per row.
    const centred = layout === 1 || (layout === 3 && i === 2);
    return { x: centred ? 210 : gap / 2 + (i % 2) * (pw + gap), y: gap / 2 + Math.floor(i / 2) * (ph + gap), w: pw, h: ph };
  });
}

export function ComicCreator({ item, creationId }: PlayProps) {
  const doc = useCreation<ComicData>("comic", creationId, starter, "My comic");
  const { data, setData } = doc;
  const [active, setActive] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [tab, setTab] = useState<"scene" | "char" | "bubble" | "prop">("char");
  const [mood, setMood] = useState<Mood>("happy");
  const pageRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ panel: number; id: string; dx: number; dy: number; svg: SVGSVGElement } | null>(null);

  const panels = data.panels.slice(0, data.layout);
  const sel = selected ? panels[active]?.items.find((i) => i.id === selected) : undefined;

  const updatePanel = useCallback((p: number, fn: (panel: Panel) => Panel) => setData((d) => ({ ...d, panels: d.panels.map((x, i) => (i === p ? fn(x) : x)) })), [setData]);
  const updateItem = (patch: Partial<Item>) => selected && updatePanel(active, (p) => ({ ...p, items: p.items.map((i) => (i.id === selected ? ({ ...i, ...patch } as Item) : i)) }));

  const add = (it: Item) => {
    sfx("pop");
    updatePanel(active, (p) => ({ ...p, items: [...p.items, it].slice(-20) }));
    setSelected(it.id);
  };

  const toLocal = (svg: SVGSVGElement, e: React.PointerEvent) => {
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = svg.getScreenCTM();
    return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
  };

  const save = async () => {
    await doc.save(await svgThumbnail(pageRef.current, 360));
  };

  const pagePos = pagePositions(data.layout);
  const pageH = Math.max(...pagePos.map((p) => p.y + p.h)) + 10;

  return (
    <PlayFrame
      item={item}
      dark={false}
      actions={
        <CreateActions
          kind="comic"
          title={doc.title}
          onTitle={doc.setTitle}
          onSave={() => void save()}
          saving={doc.saving}
          dirty={doc.dirty}
          onOpen={(id) => {
            setActive(0);
            setSelected(null);
            void doc.open(id);
          }}
          onNew={doc.reset}
          currentId={doc.id}
          extra={
            <button type="button" onClick={() => void exportSvgPng(pageRef.current, `${safeFileName(doc.title)}.png`)} className="hidden h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold hover:bg-surface-2 sm:inline-flex">
              <Download className="size-4" /> Image
            </button>
          }
        />
      }
    >
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-3 p-3 lg:flex-row">
        {/* Library */}
        <aside className="flex shrink-0 flex-col rounded-3xl border border-border bg-surface shadow-card lg:w-72">
          <div className="flex gap-1 border-b border-border p-2">
            {LAYOUTS.map((l) => (
              <button key={l.n} type="button" onClick={() => setData((d) => ({ ...d, layout: l.n }))} className={cn("flex-1 rounded-lg px-1 py-1.5 text-[11px] font-semibold", data.layout === l.n ? "bg-primary text-primary-fg" : "bg-surface-2 hover:bg-primary-soft")}>
                {l.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-4 border-b border-border text-xs font-semibold">
            {(["scene", "char", "bubble", "prop"] as const).map((t) => (
              <button key={t} type="button" onClick={() => setTab(t)} className={cn("py-2.5", tab === t ? "text-primary shadow-[inset_0_-2px_0_rgb(var(--primary))]" : "text-muted")}>
                {t === "scene" ? "Scenes" : t === "char" ? "People" : t === "bubble" ? "Bubbles" : "Props"}
              </button>
            ))}
          </div>
          <div className="max-h-[50vh] overflow-y-auto p-3 lg:max-h-none lg:flex-1">
            <p className="mb-2 text-xs text-muted">Adding to panel {active + 1}. Tap a panel to choose it.</p>
            {tab === "scene" && (
              <div className="grid grid-cols-2 gap-2">
                {SCENES.map((s) => (
                  <button key={s} type="button" onClick={() => updatePanel(active, (p) => ({ ...p, scene: s }))} className={cn("overflow-hidden rounded-xl ring-2 transition", panels[active]?.scene === s ? "ring-primary" : "ring-transparent hover:ring-primary/40")}>
                    <svg viewBox="0 0 400 300" className="block w-full" aria-hidden>
                      <SceneBg scene={s} id={`thumb-${s}`} />
                    </svg>
                    <span className="block bg-surface-2 py-1 text-[11px] font-semibold">{SCENE_LABEL[s]}</span>
                  </button>
                ))}
              </div>
            )}
            {tab === "char" && (
              <>
                <div className="mb-2 flex flex-wrap gap-1">
                  {MOODS.map((m) => (
                    <button key={m} type="button" onClick={() => setMood(m)} className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize", mood === m ? "bg-primary text-primary-fg" : "bg-surface-2")}>
                      {m}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {CHARACTERS.map((c) => (
                    <button key={c} type="button" onClick={() => add({ id: uid(), type: "char", kind: c, mood, x: 200, y: 200, s: 1, flip: false })} className="rounded-xl bg-surface-2 p-1 transition hover:bg-primary-soft" title={CHARACTER_LABEL[c]}>
                      <svg viewBox="-60 -80 120 150" className="block w-full" aria-hidden>
                        <CharacterArt kind={c} mood={mood} />
                      </svg>
                      <span className="block truncate text-[10px] font-semibold">{CHARACTER_LABEL[c]}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
            {tab === "bubble" && (
              <div className="grid grid-cols-2 gap-2">
                {(["speech", "thought", "shout", "caption"] as BubbleKind[]).map((b) => (
                  <button key={b} type="button" onClick={() => add({ id: uid(), type: "bubble", kind: b, text: b === "caption" ? "Meanwhile..." : b === "shout" ? "Wow!" : "Hello!", x: 200, y: 80, s: 1, flip: false })} className="rounded-xl bg-surface-2 p-2 transition hover:bg-primary-soft">
                    <svg viewBox="-70 -45 140 90" className="block w-full" aria-hidden>
                      <Bubble kind={b} text={b === "caption" ? "Meanwhile..." : b === "shout" ? "Wow!" : "Hello!"} flip={false} />
                    </svg>
                    <span className="block text-[11px] font-semibold capitalize">{b}</span>
                  </button>
                ))}
              </div>
            )}
            {tab === "prop" && (
              <div className="grid grid-cols-4 gap-2">
                {PROPS.map((p) => (
                  <button key={p} type="button" onClick={() => add({ id: uid(), type: "prop", kind: p, x: 200, y: 220, s: 1.3, flip: false })} className="rounded-xl bg-surface-2 p-1.5 transition hover:bg-primary-soft" title={p}>
                    <svg viewBox="-36 -36 72 72" className="block w-full" aria-hidden>
                      <PropArt kind={p} />
                    </svg>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>

        {/* Editor */}
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {sel && (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface p-2 shadow-soft">
              {sel.type === "bubble" && <input autoFocus value={sel.text} onChange={(e) => updateItem({ text: e.target.value.slice(0, 90) })} className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-surface-2 px-3 text-sm" aria-label="Bubble text" />}
              {sel.type === "char" && (
                <div className="flex flex-wrap gap-1">
                  {MOODS.map((m) => (
                    <button key={m} type="button" onClick={() => updateItem({ mood: m })} className={cn("rounded-full px-2.5 py-1 text-xs font-semibold capitalize", sel.mood === m ? "bg-primary text-primary-fg" : "bg-surface-2")}>
                      {m}
                    </button>
                  ))}
                </div>
              )}
              <div className="ml-auto flex gap-1">
                {[
                  { icon: Minus, label: "Smaller", fn: () => updateItem({ s: Math.max(0.4, sel.s - 0.15) }) },
                  { icon: Plus, label: "Bigger", fn: () => updateItem({ s: Math.min(2.5, sel.s + 0.15) }) },
                  { icon: FlipHorizontal, label: "Flip", fn: () => updateItem({ flip: !sel.flip }) },
                  { icon: ArrowUpToLine, label: "Bring to front", fn: () => updatePanel(active, (p) => ({ ...p, items: [...p.items.filter((i) => i.id !== sel.id), sel] })) },
                  {
                    icon: Trash2,
                    label: "Delete",
                    fn: () => {
                      updatePanel(active, (p) => ({ ...p, items: p.items.filter((i) => i.id !== sel.id) }));
                      setSelected(null);
                    },
                  },
                ].map((b) => (
                  <button key={b.label} type="button" onClick={b.fn} title={b.label} aria-label={b.label} className="inline-flex size-9 items-center justify-center rounded-xl bg-surface-2 hover:bg-primary-soft">
                    <b.icon className="size-4" />
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className={cn("grid gap-3 rounded-3xl bg-slate-800 p-3 shadow-lift", data.layout === 1 ? "grid-cols-1" : "sm:grid-cols-2")}>
            {panels.map((panel, pi) => (
              <svg
                key={pi}
                viewBox="0 0 400 300"
                className={cn("block w-full touch-none select-none rounded-lg bg-white ring-4 transition", pi === active ? "ring-amber-400" : "ring-slate-900", data.layout === 3 && pi === 2 && "sm:col-span-2 sm:mx-auto sm:w-1/2")}
                onPointerDown={(e) => {
                  setActive(pi);
                  if (e.target === e.currentTarget || (e.target as Element).closest("[data-item]") === null) setSelected(null);
                }}
                onPointerMove={(e) => {
                  const d = drag.current;
                  if (!d || d.panel !== pi) return;
                  const p = toLocal(d.svg, e);
                  updatePanel(pi, (pp) => ({ ...pp, items: pp.items.map((i) => (i.id === d.id ? { ...i, x: Math.max(0, Math.min(400, p.x - d.dx)), y: Math.max(0, Math.min(300, p.y - d.dy)) } : i)) }));
                }}
                onPointerUp={() => (drag.current = null)}
                onPointerLeave={() => (drag.current = null)}
                role="group"
                aria-label={`Panel ${pi + 1}`}
              >
                <SceneBg scene={panel.scene} id={`edit-${pi}`} />
                {panel.items.map((it) => (
                  <g
                    key={it.id}
                    data-item
                    className="cursor-grab"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setActive(pi);
                      setSelected(it.id);
                      const svg = e.currentTarget.ownerSVGElement!;
                      svg.setPointerCapture(e.pointerId);
                      const p = toLocal(svg, e);
                      drag.current = { panel: pi, id: it.id, dx: p.x - it.x, dy: p.y - it.y, svg };
                    }}
                  >
                    <ItemArt item={it} />
                    {selected === it.id && pi === active && <circle cx={it.x} cy={it.y} r="5" fill="#F59E0B" stroke="#fff" strokeWidth="2" />}
                  </g>
                ))}
              </svg>
            ))}
          </div>
          <p className="text-center text-xs text-muted">Drag anything to move it. Select it to resize, flip, change the mood or edit the words.</p>
        </div>
      </div>

      {/* Composed page, used for thumbnails and image export */}
      <svg ref={pageRef} viewBox={`0 0 820 ${pageH}`} className="hidden" aria-hidden>
        <rect width="820" height={pageH} fill="#1E293B" />
        {panels.map((panel, i) => (
          <g key={i} transform={`translate(${pagePos[i].x} ${pagePos[i].y})`}>
            <clipPath id={`page-clip-${i}`}>
              <rect width="400" height="300" />
            </clipPath>
            <g clipPath={`url(#page-clip-${i})`}>
              <PanelContent panel={panel} id={`page-${i}`} />
            </g>
            <rect width="400" height="300" fill="none" stroke="#0F172A" strokeWidth="5" />
          </g>
        ))}
      </svg>
    </PlayFrame>
  );
}
