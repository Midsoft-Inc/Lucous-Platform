"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Download, GitBranchPlus, LayoutGrid, Plus, Trash2, ZoomIn, ZoomOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { PlayFrame, sfx } from "../kit";
import type { PlayProps } from "../router";
import { CreateActions, exportSvgPng, safeFileName, svgThumbnail, useCreation } from "./create-kit";

type Node = { id: string; text: string; x: number; y: number; color: string; parent: string | null };
type MapData = { nodes: Node[] };
const COLORS = ["#F97316", "#2563EB", "#16A34A", "#7C3AED", "#DB2777", "#0EA5E9", "#CA8A04", "#DC2626"];
const W = 1400;
const H = 900;
const uid = () => Math.random().toString(36).slice(2, 9);

const TEMPLATES: Record<string, () => MapData> = {
  Blank: () => ({ nodes: [{ id: "root", text: "My big idea", x: 0, y: 0, color: "#0F172A", parent: null }] }),
  "Water cycle": () =>
    layout({
      nodes: [
        { id: "root", text: "Water cycle", x: 0, y: 0, color: "#0F172A", parent: null },
        ...[
          ["e", "Evaporation", "#F97316", ["Sun heats water", "Water → vapour"]],
          ["c", "Condensation", "#2563EB", ["Vapour cools", "Clouds form"]],
          ["p", "Precipitation", "#0EA5E9", ["Rain", "Snow", "Hail"]],
          ["s", "Collection", "#16A34A", ["Rivers", "Oceans", "Groundwater"]],
        ].flatMap(([id, text, color, kids]) => [
          { id: id as string, text: text as string, x: 0, y: 0, color: color as string, parent: "root" },
          ...(kids as string[]).map((k) => ({ id: uid(), text: k, x: 0, y: 0, color: color as string, parent: id as string })),
        ]),
      ],
    }),
  "Book report": () =>
    layout({
      nodes: [
        { id: "root", text: "Book title", x: 0, y: 0, color: "#0F172A", parent: null },
        ...["Characters", "Setting", "Problem", "Solution", "My opinion"].map((t, i) => ({ id: `b${i}`, text: t, x: 0, y: 0, color: COLORS[i], parent: "root" })),
      ],
    }),
};

const width = (n: Node, isRoot: boolean) => Math.max(isRoot ? 160 : 110, n.text.length * (isRoot ? 11 : 8.5) + 36);
const depthOf = (nodes: Node[], n: Node) => {
  let d = 0;
  let p = n.parent;
  while (p && d < 20) {
    d++;
    p = nodes.find((x) => x.id === p)?.parent ?? null;
  }
  return d;
};

/** Radial layout: branches spread round the centre, children fan out from their branch. */
function layout(data: MapData): MapData {
  const nodes = data.nodes.map((n) => ({ ...n }));
  const root = nodes.find((n) => !n.parent);
  if (!root) return data;
  root.x = 0;
  root.y = 0;
  const kids = (id: string) => nodes.filter((n) => n.parent === id);
  const leaves = (id: string): number => {
    const k = kids(id);
    return k.length ? k.reduce((s, c) => s + leaves(c.id), 0) : 1;
  };
  const place = (id: string, a0: number, a1: number, depth: number) => {
    const k = kids(id);
    const total = k.reduce((s, c) => s + leaves(c.id), 0) || 1;
    let a = a0;
    for (const c of k) {
      const span = ((a1 - a0) * leaves(c.id)) / total;
      const mid = a + span / 2;
      const r = 230 * depth + (depth > 1 ? 40 : 0);
      c.x = Math.cos(mid) * r * 1.35;
      c.y = Math.sin(mid) * r * 0.85;
      place(c.id, a, a + span, depth + 1);
      a += span;
    }
  };
  place(root.id, -Math.PI / 2, (Math.PI * 3) / 2, 1);
  return { nodes };
}

export function MindMap({ item, creationId }: PlayProps) {
  const doc = useCreation<MapData>("mindmap", creationId, TEMPLATES.Blank, "My mind map");
  const { data, setData } = doc;
  const [selected, setSelected] = useState<string>("root");
  const [view, setView] = useState({ x: -W / 2, y: -H / 2, zoom: 1 });
  const svgRef = useRef<SVGSVGElement>(null);
  const exportRef = useRef<SVGSVGElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const drag = useRef<{ kind: "node" | "pan"; id?: string; sx: number; sy: number; ox: number; oy: number; moved: boolean } | null>(null);

  const nodes = data.nodes;
  const sel = nodes.find((n) => n.id === selected) ?? nodes[0];
  const rootId = nodes.find((n) => !n.parent)?.id;

  useEffect(() => setSelected(rootId ?? "root"), [doc.version, rootId]);

  const toWorld = (e: { clientX: number; clientY: number }) => {
    const r = svgRef.current!.getBoundingClientRect();
    const vw = W / view.zoom;
    const vh = (vw * r.height) / r.width;
    return { x: view.x + ((e.clientX - r.left) / r.width) * vw, y: view.y + ((e.clientY - r.top) / r.height) * vh };
  };

  const addChild = (parentId = sel.id) => {
    const parent = nodes.find((n) => n.id === parentId);
    if (!parent || nodes.length >= 120) return;
    sfx("pop");
    const siblings = nodes.filter((n) => n.parent === parentId).length;
    const isRoot = !parent.parent;
    const angle = isRoot ? (siblings * Math.PI * 2) / 6 - Math.PI / 2 : Math.atan2(parent.y, parent.x) + (siblings - 1) * 0.45;
    const dist = isRoot ? 300 : 230;
    const n: Node = { id: uid(), text: isRoot ? "New branch" : "New idea", x: parent.x + Math.cos(angle) * dist, y: parent.y + Math.sin(angle) * dist * 0.75, color: isRoot ? COLORS[siblings % COLORS.length] : parent.color, parent: parentId };
    setData((d) => ({ nodes: [...d.nodes, n] }));
    setSelected(n.id);
    setTimeout(() => inputRef.current?.select(), 30);
  };

  const remove = () => {
    if (!sel.parent) return;
    const gone = new Set([sel.id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const n of nodes)
        if (n.parent && gone.has(n.parent) && !gone.has(n.id)) {
          gone.add(n.id);
          grew = true;
        }
    }
    setData((d) => ({ nodes: d.nodes.filter((n) => !gone.has(n.id)) }));
    setSelected(sel.parent);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = document.activeElement === inputRef.current;
      if (e.key === "Tab") {
        e.preventDefault();
        addChild();
      } else if (e.key === "Enter" && typing) {
        e.preventDefault();
        if (sel.parent) addChild(sel.parent);
      } else if ((e.key === "Delete" || e.key === "Backspace") && !typing && document.activeElement?.tagName !== "INPUT") remove();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const bounds = useMemo(() => {
    const xs = nodes.map((n) => n.x);
    const ys = nodes.map((n) => n.y);
    return { x: Math.min(...xs) - 200, y: Math.min(...ys) - 80, w: Math.max(...xs) - Math.min(...xs) + 400, h: Math.max(...ys) - Math.min(...ys) + 160 };
  }, [nodes]);

  const edges = nodes
    .filter((n) => n.parent)
    .map((n) => {
      const p = nodes.find((x) => x.id === n.parent);
      if (!p) return null;
      const mx = (p.x + n.x) / 2;
      return <path key={n.id} d={`M${p.x} ${p.y} C${mx} ${p.y}, ${mx} ${n.y}, ${n.x} ${n.y}`} stroke={n.color} strokeWidth={p.parent ? 3 : 6} fill="none" strokeLinecap="round" opacity=".8" />;
    });

  const nodeEls = (interactive: boolean) =>
    nodes.map((n) => {
      const isRoot = !n.parent;
      const d = depthOf(nodes, n);
      const w = width(n, isRoot);
      const h = isRoot ? 64 : d === 1 ? 48 : 40;
      return (
        <g
          key={n.id}
          transform={`translate(${n.x} ${n.y})`}
          className={interactive ? "cursor-grab" : undefined}
          onPointerDown={
            interactive
              ? (e) => {
                  e.stopPropagation();
                  svgRef.current!.setPointerCapture(e.pointerId);
                  setSelected(n.id);
                  drag.current = { kind: "node", id: n.id, sx: e.clientX, sy: e.clientY, ox: n.x, oy: n.y, moved: false };
                }
              : undefined
          }
          onDoubleClick={interactive ? () => inputRef.current?.select() : undefined}
        >
          <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={h / 2} fill={isRoot ? n.color : d === 1 ? n.color : "#FFFFFF"} stroke={n.color} strokeWidth={3} />
          {interactive && selected === n.id && <rect x={-w / 2 - 6} y={-h / 2 - 6} width={w + 12} height={h + 12} rx={h / 2 + 6} fill="none" stroke="#F59E0B" strokeWidth="3" strokeDasharray="6 4" />}
          <text textAnchor="middle" y={isRoot ? 7 : 5} fontSize={isRoot ? 20 : d === 1 ? 16 : 14} fontWeight={isRoot || d === 1 ? 800 : 600} fill={isRoot || d === 1 ? "#FFFFFF" : "#1E293B"} fontFamily="Poppins, system-ui, sans-serif">
            {n.text || " "}
          </text>
        </g>
      );
    });

  const save = async () => doc.save(await svgThumbnail(exportRef.current, 360));

  return (
    <PlayFrame
      item={item}
      dark={false}
      actions={
        <CreateActions
          kind="mindmap"
          title={doc.title}
          onTitle={doc.setTitle}
          onSave={() => void save()}
          saving={doc.saving}
          dirty={doc.dirty}
          onOpen={(id) => void doc.open(id)}
          onNew={doc.reset}
          currentId={doc.id}
          extra={
            <button type="button" onClick={() => void exportSvgPng(exportRef.current, `${safeFileName(doc.title)}.png`, 1)} className="hidden h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold hover:bg-surface-2 sm:inline-flex">
              <Download className="size-4" /> Image
            </button>
          }
        />
      }
    >
      <div className="flex flex-1 flex-col">
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface px-3 py-2">
          <input ref={inputRef} value={sel?.text ?? ""} onChange={(e) => setData((d) => ({ nodes: d.nodes.map((n) => (n.id === sel.id ? { ...n, text: e.target.value.slice(0, 60) } : n)) }))} className="h-9 w-48 rounded-xl border border-border bg-surface-2 px-3 text-sm font-semibold sm:w-64" aria-label="Selected idea text" />
          <button type="button" onClick={() => addChild()} className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-fg" title="Add child (Tab)">
            <Plus className="size-4" /> Idea
          </button>
          <button type="button" onClick={() => sel.parent && addChild(sel.parent)} disabled={!sel?.parent} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold disabled:opacity-40" title="Add sibling (Enter)">
            <GitBranchPlus className="size-4" /> Sibling
          </button>
          <div className="flex gap-1">
            {COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setData((d) => ({ nodes: d.nodes.map((n) => (n.id === sel.id ? { ...n, color: c } : n)) }))} className={cn("size-6 rounded-full ring-2 ring-offset-1 ring-offset-surface", sel?.color === c ? "ring-primary" : "ring-transparent")} style={{ background: c }} aria-label={`Colour ${c}`} />
            ))}
          </div>
          <button type="button" onClick={remove} disabled={!sel?.parent} className="inline-flex size-9 items-center justify-center rounded-xl text-muted hover:bg-danger-soft hover:text-danger disabled:opacity-40" aria-label="Delete idea">
            <Trash2 className="size-4" />
          </button>
          <div className="ml-auto flex items-center gap-1">
            <select
              onChange={(e) => {
                const t = TEMPLATES[e.target.value];
                if (t && window.confirm("Replace your map with this template?")) setData(t());
                e.target.value = "";
              }}
              defaultValue=""
              className="h-9 rounded-xl border border-border bg-surface px-2 text-sm font-semibold"
              aria-label="Templates"
            >
              <option value="" disabled>
                Templates…
              </option>
              {Object.keys(TEMPLATES).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <button type="button" onClick={() => setData((d) => layout(d))} className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold" title="Tidy layout">
              <LayoutGrid className="size-4" /> Tidy
            </button>
            <button type="button" onClick={() => setView((v) => ({ ...v, zoom: Math.min(2.5, v.zoom * 1.2) }))} className="inline-flex size-9 items-center justify-center rounded-xl border border-border bg-surface" aria-label="Zoom in">
              <ZoomIn className="size-4" />
            </button>
            <button type="button" onClick={() => setView((v) => ({ ...v, zoom: Math.max(0.35, v.zoom / 1.2) }))} className="inline-flex size-9 items-center justify-center rounded-xl border border-border bg-surface" aria-label="Zoom out">
              <ZoomOut className="size-4" />
            </button>
          </div>
        </div>
        <svg
          ref={svgRef}
          viewBox={`${view.x} ${view.y} ${W / view.zoom} ${H / view.zoom}`}
          preserveAspectRatio="xMidYMid meet"
          className="min-h-[60vh] w-full flex-1 touch-none select-none bg-[radial-gradient(circle,rgb(var(--border))_1px,transparent_1px)] [background-size:24px_24px]"
          onPointerDown={(e) => {
            svgRef.current!.setPointerCapture(e.pointerId);
            drag.current = { kind: "pan", sx: e.clientX, sy: e.clientY, ox: view.x, oy: view.y, moved: false };
          }}
          onPointerMove={(e) => {
            const d = drag.current;
            if (!d) return;
            const r = svgRef.current!.getBoundingClientRect();
            const scale = W / view.zoom / r.width;
            const dx = (e.clientX - d.sx) * scale;
            const dy = (e.clientY - d.sy) * scale;
            d.moved = true;
            if (d.kind === "pan") setView((v) => ({ ...v, x: d.ox - dx, y: d.oy - dy }));
            else setData((m) => ({ nodes: m.nodes.map((n) => (n.id === d.id ? { ...n, x: d.ox + dx, y: d.oy + dy } : n)) }));
          }}
          onPointerUp={() => (drag.current = null)}
          onWheel={(e) => {
            const p = toWorld(e);
            const zoom = Math.max(0.35, Math.min(2.5, view.zoom * (e.deltaY < 0 ? 1.1 : 0.9)));
            const k = view.zoom / zoom;
            setView({ zoom, x: p.x - (p.x - view.x) * k, y: p.y - (p.y - view.y) * k });
          }}
          role="application"
          aria-label="Mind map canvas. Tab adds an idea, Enter adds a sibling, Delete removes."
        >
          {edges}
          {nodeEls(true)}
        </svg>
        <p className="border-t border-border bg-surface px-3 py-1.5 text-center text-xs text-muted">Drag ideas to move them · drag the background to pan · Tab = new idea · Enter = sibling · scroll to zoom</p>
      </div>
      <svg ref={exportRef} viewBox={`${bounds.x} ${bounds.y} ${bounds.w} ${bounds.h}`} className="hidden" aria-hidden>
        <rect x={bounds.x} y={bounds.y} width={bounds.w} height={bounds.h} fill="#FFFFFF" />
        {edges}
        {nodeEls(false)}
      </svg>
    </PlayFrame>
  );
}
