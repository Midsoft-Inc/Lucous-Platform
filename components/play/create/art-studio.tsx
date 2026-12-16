"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Brush, Circle, Download, Eraser, Highlighter, Minus, PaintBucket, Pencil, Redo2, SprayCan, Square, Stamp, Trash2, Type, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { PlayFrame, sfx } from "../kit";
import type { PlayProps } from "../router";
import { CreateActions, downloadFile, safeFileName, useCreation } from "./create-kit";

const CW = 1200;
const CH = 800;
type Tool = "pencil" | "brush" | "marker" | "spray" | "eraser" | "fill" | "line" | "rect" | "ellipse" | "stamp" | "text";
const TOOLS: { key: Tool; label: string; icon: typeof Brush }[] = [
  { key: "pencil", label: "Pencil", icon: Pencil },
  { key: "brush", label: "Brush", icon: Brush },
  { key: "marker", label: "Marker", icon: Highlighter },
  { key: "spray", label: "Spray", icon: SprayCan },
  { key: "eraser", label: "Eraser", icon: Eraser },
  { key: "fill", label: "Fill", icon: PaintBucket },
  { key: "line", label: "Line", icon: Minus },
  { key: "rect", label: "Rectangle", icon: Square },
  { key: "ellipse", label: "Ellipse", icon: Circle },
  { key: "stamp", label: "Stamp", icon: Stamp },
  { key: "text", label: "Text", icon: Type },
];
const PALETTE = ["#0F172A", "#FFFFFF", "#64748B", "#DC2626", "#F97316", "#F59E0B", "#FACC15", "#84CC16", "#16A34A", "#14B8A6", "#0EA5E9", "#2563EB", "#6366F1", "#7C3AED", "#DB2777", "#F9A8D4", "#92400E", "#FDE68A"];
const STAMPS = ["star", "heart", "flower", "sun", "tree", "house", "cloud", "fish"] as const;
type StampKey = (typeof STAMPS)[number];
const PAGES = ["blank", "butterfly", "house", "fish", "grid"] as const;
type Page = (typeof PAGES)[number];

type ArtData = { image: string };
const blank = (): ArtData => ({ image: "" });

function stampPath(kind: StampKey, x: number, y: number, s: number) {
  const p = new Path2D();
  switch (kind) {
    case "star":
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? s * 0.42 : s;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        if (i) p.lineTo(x + r * Math.cos(a), y + r * Math.sin(a));
        else p.moveTo(x + r * Math.cos(a), y + r * Math.sin(a));
      }
      p.closePath();
      break;
    case "heart":
      p.moveTo(x, y + s * 0.8);
      p.bezierCurveTo(x - s * 1.3, y - s * 0.1, x - s * 0.6, y - s * 1.1, x, y - s * 0.35);
      p.bezierCurveTo(x + s * 0.6, y - s * 1.1, x + s * 1.3, y - s * 0.1, x, y + s * 0.8);
      break;
    case "flower":
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        p.moveTo(x + Math.cos(a) * s * 0.55 + s * 0.4, y + Math.sin(a) * s * 0.55);
        p.arc(x + Math.cos(a) * s * 0.55, y + Math.sin(a) * s * 0.55, s * 0.4, 0, Math.PI * 2);
      }
      break;
    case "sun":
      p.arc(x, y, s * 0.5, 0, Math.PI * 2);
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        p.moveTo(x + Math.cos(a) * s * 0.65, y + Math.sin(a) * s * 0.65);
        p.lineTo(x + Math.cos(a + 0.12) * s, y + Math.sin(a + 0.12) * s);
        p.lineTo(x + Math.cos(a - 0.12) * s, y + Math.sin(a - 0.12) * s);
        p.closePath();
      }
      break;
    case "tree":
      p.rect(x - s * 0.15, y, s * 0.3, s);
      p.moveTo(x, y - s);
      p.lineTo(x + s * 0.7, y + s * 0.2);
      p.lineTo(x - s * 0.7, y + s * 0.2);
      p.closePath();
      break;
    case "house":
      p.rect(x - s * 0.7, y - s * 0.1, s * 1.4, s);
      p.moveTo(x - s * 0.9, y - s * 0.1);
      p.lineTo(x, y - s * 0.9);
      p.lineTo(x + s * 0.9, y - s * 0.1);
      p.closePath();
      break;
    case "cloud":
      p.arc(x - s * 0.5, y, s * 0.4, 0, Math.PI * 2);
      p.moveTo(x + s * 0.55, y);
      p.arc(x, y - s * 0.2, s * 0.55, 0, Math.PI * 2);
      p.moveTo(x + s * 0.9, y);
      p.arc(x + s * 0.55, y + s * 0.05, s * 0.38, 0, Math.PI * 2);
      break;
    case "fish":
      p.ellipse(x, y, s * 0.75, s * 0.45, 0, 0, Math.PI * 2);
      p.moveTo(x + s * 0.6, y);
      p.lineTo(x + s * 1.2, y - s * 0.45);
      p.lineTo(x + s * 1.2, y + s * 0.45);
      p.closePath();
      break;
  }
  return p;
}

/** Draws a colouring-page outline in black onto the canvas. */
function drawPage(c: CanvasRenderingContext2D, page: Page) {
  c.fillStyle = "#FFFFFF";
  c.fillRect(0, 0, CW, CH);
  c.strokeStyle = "#111827";
  c.lineWidth = 6;
  c.lineJoin = "round";
  c.lineCap = "round";
  const s = (d: string) => c.stroke(new Path2D(d));
  switch (page) {
    case "grid":
      c.lineWidth = 1;
      c.strokeStyle = "#E2E8F0";
      for (let x = 40; x < CW; x += 40) s(`M${x} 0 V${CH}`);
      for (let y = 40; y < CH; y += 40) s(`M0 ${y} H${CW}`);
      break;
    case "butterfly":
      s("M600 250 Q590 400 600 600 Q610 400 600 250Z");
      s("M598 300 C450 120 250 160 300 330 C330 430 500 420 596 380Z");
      s("M602 300 C750 120 950 160 900 330 C870 430 700 420 604 380Z");
      s("M596 400 C470 420 360 520 430 620 C500 700 580 560 598 470Z");
      s("M604 400 C730 420 840 520 770 620 C700 700 620 560 602 470Z");
      s("M600 250 Q560 170 520 150 M600 250 Q640 170 680 150");
      [[400, 290, 40], [800, 290, 40], [480, 560, 28], [720, 560, 28]].forEach(([x, y, r]) => s(`M${x + r} ${y} A${r} ${r} 0 1 0 ${x - r} ${y} A${r} ${r} 0 1 0 ${x + r} ${y}`));
      break;
    case "house":
      s("M60 700 H1140");
      s("M300 700 V400 H700 V700");
      s("M260 410 L500 220 L740 410Z");
      s("M450 700 V560 H550 V700");
      s("M340 460 H420 V530 H340Z M580 460 H660 V530 H580Z");
      s("M920 120 m70 0 a70 70 0 1 0 -140 0 a70 70 0 1 0 140 0");
      s("M900 700 V560 M900 560 C820 560 800 440 900 420 C1000 440 980 560 900 560");
      s("M120 180 q40 -50 90 -10 q50 -30 80 20 q40 10 10 50 H120 q-40 -30 0 -60Z");
      break;
    case "fish":
      s("M260 400 C360 220 700 200 860 400 C700 600 360 580 260 400Z");
      s("M860 400 L1040 260 L1000 400 L1040 540Z");
      s("M420 400 m26 0 a26 26 0 1 0 -52 0 a26 26 0 1 0 52 0");
      s("M520 280 Q600 400 520 520 M620 270 Q700 400 620 530 M720 300 Q780 400 720 500");
      s("M500 240 Q560 140 700 200 M520 560 Q580 640 680 600");
      s("M140 200 m20 0 a20 20 0 1 0 -40 0 a20 20 0 1 0 40 0 M180 120 m14 0 a14 14 0 1 0 -28 0 a14 14 0 1 0 28 0");
      break;
  }
}

/** Scanline flood fill with a small colour tolerance. */
function floodFill(c: CanvasRenderingContext2D, x0: number, y0: number, hex: string) {
  const img = c.getImageData(0, 0, CW, CH);
  const d = img.data;
  const idx = (x: number, y: number) => (y * CW + x) * 4;
  const start = idx(x0, y0);
  const [tr, tg, tb, ta] = [d[start], d[start + 1], d[start + 2], d[start + 3]];
  const fr = parseInt(hex.slice(1, 3), 16);
  const fg = parseInt(hex.slice(3, 5), 16);
  const fb = parseInt(hex.slice(5, 7), 16);
  if (Math.abs(tr - fr) < 4 && Math.abs(tg - fg) < 4 && Math.abs(tb - fb) < 4) return;
  const match = (i: number) => Math.abs(d[i] - tr) + Math.abs(d[i + 1] - tg) + Math.abs(d[i + 2] - tb) + Math.abs(d[i + 3] - ta) < 90;
  const stack: [number, number][] = [[x0, y0]];
  while (stack.length) {
    const [x, y] = stack.pop()!;
    let lx = x;
    while (lx >= 0 && match(idx(lx, y))) lx--;
    lx++;
    let up = false;
    let down = false;
    for (let cx = lx; cx < CW && match(idx(cx, y)); cx++) {
      const i = idx(cx, y);
      d[i] = fr;
      d[i + 1] = fg;
      d[i + 2] = fb;
      d[i + 3] = 255;
      if (y > 0) {
        const m = match(idx(cx, y - 1));
        if (m && !up) stack.push([cx, y - 1]);
        up = m;
      }
      if (y < CH - 1) {
        const m = match(idx(cx, y + 1));
        if (m && !down) stack.push([cx, y + 1]);
        down = m;
      }
    }
  }
  c.putImageData(img, 0, 0);
}

export function ArtStudio({ item, creationId }: PlayProps) {
  const doc = useCreation<ArtData>("drawing", creationId, blank, "My artwork");
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlay = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<Tool>("brush");
  const [color, setColor] = useState("#2563EB");
  const [size, setSize] = useState(14);
  const [stamp, setStamp] = useState<StampKey>("star");
  const [text, setText] = useState("Hello!");
  const undo = useRef<ImageData[]>([]);
  const redo = useRef<ImageData[]>([]);
  const [, bump] = useState(0);
  const drag = useRef<{ x: number; y: number; lastX: number; lastY: number } | null>(null);

  const ctx = () => canvas.current!.getContext("2d", { willReadFrequently: true })!;
  const snapshot = useCallback(() => {
    undo.current.push(ctx().getImageData(0, 0, CW, CH));
    if (undo.current.length > 30) undo.current.shift();
    redo.current = [];
    bump((n) => n + 1);
  }, []);

  // Load the saved image (or a blank page) whenever a document is opened.
  useEffect(() => {
    const c = ctx();
    drawPage(c, "blank");
    undo.current = [];
    redo.current = [];
    if (doc.data.image) {
      const img = new Image();
      img.onload = () => c.drawImage(img, 0, 0, CW, CH);
      img.src = doc.data.image;
    }
    bump((n) => n + 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc.version, doc.loading]);

  const pos = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: Math.round(((e.clientX - r.left) / r.width) * CW), y: Math.round(((e.clientY - r.top) / r.height) * CH) };
  };

  const style = (c: CanvasRenderingContext2D) => {
    c.globalCompositeOperation = "source-over";
    c.globalAlpha = 1;
    c.strokeStyle = color;
    c.fillStyle = color;
    c.lineWidth = size;
    c.lineCap = "round";
    c.lineJoin = "round";
    c.shadowBlur = 0;
    if (tool === "pencil") c.lineWidth = Math.max(2, size / 4);
    if (tool === "marker") {
      c.globalAlpha = 0.35;
      c.lineCap = "square";
    }
    if (tool === "brush") {
      c.shadowBlur = size / 3;
      c.shadowColor = color;
    }
    if (tool === "eraser") {
      c.strokeStyle = "#FFFFFF";
      c.lineWidth = size * 1.6;
    }
  };

  const shapePreview = (c: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }) => {
    style(c);
    c.beginPath();
    if (tool === "line") {
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
    } else if (tool === "rect") c.rect(Math.min(a.x, b.x), Math.min(a.y, b.y), Math.abs(b.x - a.x), Math.abs(b.y - a.y));
    else c.ellipse((a.x + b.x) / 2, (a.y + b.y) / 2, Math.abs(b.x - a.x) / 2, Math.abs(b.y - a.y) / 2, 0, 0, Math.PI * 2);
    c.lineWidth = Math.max(3, size / 2);
    c.stroke();
  };

  const down = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = pos(e);
    const c = ctx();
    snapshot();
    doc.setData((d) => d); // mark dirty
    if (tool === "fill") {
      sfx("pop");
      floodFill(c, Math.max(0, Math.min(CW - 1, p.x)), Math.max(0, Math.min(CH - 1, p.y)), color);
      return;
    }
    if (tool === "stamp") {
      sfx("pop");
      style(c);
      c.fill(stampPath(stamp, p.x, p.y, size * 3 + 20), "nonzero");
      return;
    }
    if (tool === "text") {
      if (!text.trim()) return;
      sfx("pop");
      style(c);
      c.font = `800 ${size * 3 + 16}px Poppins, system-ui, sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, p.x, p.y);
      return;
    }
    drag.current = { x: p.x, y: p.y, lastX: p.x, lastY: p.y };
    if (["pencil", "brush", "marker", "eraser"].includes(tool)) {
      style(c);
      c.beginPath();
      c.arc(p.x, p.y, c.lineWidth / 2, 0, Math.PI * 2);
      c.fill();
      if (tool === "eraser") {
        c.fillStyle = "#FFFFFF";
        c.fill();
      }
    }
  };

  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const p = pos(e);
    const c = ctx();
    if (tool === "line" || tool === "rect" || tool === "ellipse") {
      const o = overlay.current!.getContext("2d")!;
      o.clearRect(0, 0, CW, CH);
      shapePreview(o, d, p);
      return;
    }
    if (tool === "spray") {
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
      c.fillStyle = color;
      for (let i = 0; i < size * 2; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * size * 1.6;
        c.fillRect(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 1.6, 1.6);
      }
      return;
    }
    style(c);
    c.beginPath();
    c.moveTo(d.lastX, d.lastY);
    c.lineTo(p.x, p.y);
    c.stroke();
    d.lastX = p.x;
    d.lastY = p.y;
  };

  const up = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d) return;
    if (tool === "line" || tool === "rect" || tool === "ellipse") {
      overlay.current!.getContext("2d")!.clearRect(0, 0, CW, CH);
      shapePreview(ctx(), d, pos(e));
    }
    const c = ctx();
    c.globalAlpha = 1;
    c.shadowBlur = 0;
  };

  const doUndo = () => {
    const img = undo.current.pop();
    if (!img) return;
    redo.current.push(ctx().getImageData(0, 0, CW, CH));
    ctx().putImageData(img, 0, 0);
    bump((n) => n + 1);
  };
  const doRedo = () => {
    const img = redo.current.pop();
    if (!img) return;
    undo.current.push(ctx().getImageData(0, 0, CW, CH));
    ctx().putImageData(img, 0, 0);
    bump((n) => n + 1);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) doRedo();
        else doUndo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const loadPage = (p: Page) => {
    if (!window.confirm("Start a new page? Unsaved drawing on this page will be replaced (you can undo).")) return;
    snapshot();
    drawPage(ctx(), p);
    doc.setData((d) => d);
  };

  const save = async () => {
    const cv = canvas.current!;
    const image = cv.toDataURL("image/jpeg", 0.85);
    const t = document.createElement("canvas");
    t.width = 360;
    t.height = 240;
    t.getContext("2d")!.drawImage(cv, 0, 0, 360, 240);
    await doc.save(t.toDataURL("image/jpeg", 0.75), { image });
  };

  return (
    <PlayFrame
      item={item}
      dark={false}
      actions={
        <CreateActions
          kind="drawing"
          title={doc.title}
          onTitle={doc.setTitle}
          onSave={() => void save()}
          saving={doc.saving}
          dirty={doc.dirty}
          onOpen={(id) => void doc.open(id)}
          onNew={doc.reset}
          currentId={doc.id}
          extra={
            <button type="button" onClick={() => downloadFile(canvas.current!.toDataURL("image/png"), `${safeFileName(doc.title)}.png`)} className="hidden h-9 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-sm font-semibold hover:bg-surface-2 sm:inline-flex">
              <Download className="size-4" /> PNG
            </button>
          }
        />
      }
    >
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col gap-3 p-3 lg:flex-row">
        {/* Tools */}
        <aside className="flex shrink-0 flex-col gap-3 rounded-3xl border border-border bg-surface p-3 shadow-card lg:w-64">
          <div className="grid grid-cols-6 gap-1.5 lg:grid-cols-4">
            {TOOLS.map((t) => (
              <button key={t.key} type="button" title={t.label} aria-label={t.label} aria-pressed={tool === t.key} onClick={() => setTool(t.key)} className={cn("flex aspect-square items-center justify-center rounded-xl transition", tool === t.key ? "bg-primary text-primary-fg shadow-soft" : "bg-surface-2 hover:bg-primary-soft")}>
                <t.icon className="size-5" />
              </button>
            ))}
            <button type="button" title="Undo (Ctrl+Z)" aria-label="Undo" onClick={doUndo} disabled={!undo.current.length} className="flex aspect-square items-center justify-center rounded-xl bg-surface-2 hover:bg-primary-soft disabled:opacity-40">
              <Undo2 className="size-5" />
            </button>
          </div>
          <div className="flex gap-1.5">
            <button type="button" onClick={doRedo} disabled={!redo.current.length} className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-xl bg-surface-2 text-xs font-semibold disabled:opacity-40">
              <Redo2 className="size-4" /> Redo
            </button>
            <button type="button" onClick={() => loadPage("blank")} className="inline-flex h-9 flex-1 items-center justify-center gap-1 rounded-xl bg-surface-2 text-xs font-semibold hover:bg-danger-soft hover:text-danger">
              <Trash2 className="size-4" /> Clear
            </button>
          </div>
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted">Colour</p>
            <div className="grid grid-cols-9 gap-1">
              {PALETTE.map((c) => (
                <button key={c} type="button" aria-label={c} onClick={() => setColor(c)} className={cn("aspect-square rounded-full ring-1 ring-black/10 transition", color === c && "scale-110 ring-2 ring-primary ring-offset-2 ring-offset-surface")} style={{ background: c }} />
              ))}
            </div>
            <label className="mt-2 flex items-center gap-2 text-xs font-semibold text-muted">
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-12 cursor-pointer rounded border border-border" /> Any colour
            </label>
          </div>
          <label className="block text-xs font-semibold text-muted">
            Size {size}
            <input type="range" min={2} max={60} value={size} onChange={(e) => setSize(Number(e.target.value))} className="lab-range mt-2 h-2 w-full appearance-none rounded-full bg-border" />
          </label>
          {tool === "stamp" && (
            <div className="grid grid-cols-4 gap-1.5">
              {STAMPS.map((s) => (
                <button key={s} type="button" onClick={() => setStamp(s)} aria-pressed={stamp === s} className={cn("rounded-lg px-1 py-1.5 text-[11px] font-semibold capitalize", stamp === s ? "bg-primary text-primary-fg" : "bg-surface-2")}>
                  {s}
                </button>
              ))}
            </div>
          )}
          {tool === "text" && <input value={text} onChange={(e) => setText(e.target.value.slice(0, 60))} className="h-10 rounded-xl border border-border bg-surface-2 px-3 text-sm" aria-label="Text to place" placeholder="Type, then tap the page" />}
          <div>
            <p className="mb-1.5 text-xs font-semibold text-muted">Colouring pages</p>
            <div className="flex flex-wrap gap-1.5">
              {PAGES.filter((p) => p !== "blank").map((p) => (
                <button key={p} type="button" onClick={() => loadPage(p)} className="rounded-lg bg-surface-2 px-2.5 py-1.5 text-xs font-semibold capitalize hover:bg-primary-soft">
                  {p}
                </button>
              ))}
            </div>
          </div>
        </aside>
        {/* Canvas */}
        <div className="relative flex flex-1 items-start justify-center">
          <div className="relative w-full max-w-[1100px] overflow-hidden rounded-2xl bg-white shadow-lift ring-1 ring-border">
            <canvas ref={canvas} width={CW} height={CH} className="block h-auto w-full touch-none" style={{ cursor: tool === "fill" ? "cell" : "crosshair" }} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} aria-label="Drawing canvas" />
            <canvas ref={overlay} width={CW} height={CH} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden />
            {doc.loading && <div className="absolute inset-0 flex items-center justify-center bg-white/70 text-sm text-slate-500">Opening…</div>}
          </div>
        </div>
      </div>
    </PlayFrame>
  );
}
