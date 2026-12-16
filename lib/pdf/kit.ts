/**
 * Server-side PDF helpers (pdf-lib): Lucous fonts, the logo, mixed Latin and
 * Devanagari text, word wrapping and a small Markdown renderer for worksheets.
 */
// fontkit's Indic (Devanagari) shaper uses generators compiled for regenerator.
import "regenerator-runtime/runtime";
import { promises as fs } from "fs";
import path from "path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage, type RGB } from "pdf-lib";

const ASSETS = path.join(process.cwd(), "assets", "pdf");
const cache = new Map<string, Buffer>();
async function asset(name: string) {
  let b = cache.get(name);
  if (!b) {
    b = await fs.readFile(path.join(ASSETS, name));
    cache.set(name, b);
  }
  return b;
}

export const BRAND = rgb(2 / 255, 127 / 255, 109 / 255); // #027F6D
export const INK = rgb(0.11, 0.1, 0.09);
export const MUTED = rgb(0.4, 0.38, 0.36);
export const LINE = rgb(0.88, 0.87, 0.85);
export const hex = (h: string): RGB => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);

export type Fonts = { regular: PDFFont; semibold: PDFFont; bold: PDFFont; deva: PDFFont; devaBold: PDFFont };
export type Kit = { doc: PDFDocument; fonts: Fonts; logo: PDFImage };

export async function createKit(title: string): Promise<Kit> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(title);
  doc.setAuthor("Lucous");
  doc.setCreator("Lucous · lucous.in");
  const [regular, semibold, bold, deva, devaBold, logo] = await Promise.all([
    asset("poppins-latin-400-normal.woff").then((b) => doc.embedFont(b, { subset: true })),
    asset("poppins-latin-600-normal.woff").then((b) => doc.embedFont(b, { subset: true })),
    asset("poppins-latin-700-normal.woff").then((b) => doc.embedFont(b, { subset: true })),
    asset("noto-sans-devanagari-devanagari-400-normal.woff").then((b) => doc.embedFont(b, { subset: true })),
    asset("noto-sans-devanagari-devanagari-700-normal.woff").then((b) => doc.embedFont(b, { subset: true })),
    asset("lucous-logo.png").then((b) => doc.embedPng(b)),
  ]);
  return { doc, fonts: { regular, semibold, bold, deva, devaBold }, logo };
}

// ── Text: Latin and Devanagari runs ──────────────────────────────────
const DEVA = /[ऀ-ॿ‌‍]+/g;
/** Characters our fonts can't draw are dropped (emoji etc.) and tabs become spaces. */
export function clean(text: string) {
  return text
    .replace(/\t/g, "    ")
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "")
    .replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "");
}

type Run = { text: string; deva: boolean };
function runs(text: string): Run[] {
  const out: Run[] = [];
  let last = 0;
  for (const m of text.matchAll(DEVA)) {
    if (m.index! > last) out.push({ text: text.slice(last, m.index), deva: false });
    out.push({ text: m[0], deva: true });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), deva: false });
  return out;
}

export function widthOf(text: string, font: PDFFont, size: number, fonts: Fonts) {
  const devaFont = font === fonts.bold || font === fonts.semibold ? fonts.devaBold : fonts.deva;
  return runs(text).reduce((w, r) => w + (r.deva ? devaFont : font).widthOfTextAtSize(r.text, size), 0);
}

export function drawText(page: PDFPage, text: string, o: { x: number; y: number; size: number; font: PDFFont; color?: RGB; fonts: Fonts }) {
  const devaFont = o.font === o.fonts.bold || o.font === o.fonts.semibold ? o.fonts.devaBold : o.fonts.deva;
  let x = o.x;
  for (const r of runs(clean(text))) {
    const f = r.deva ? devaFont : o.font;
    page.drawText(r.text, { x, y: o.y, size: o.size, font: f, color: o.color ?? INK });
    x += f.widthOfTextAtSize(r.text, o.size);
  }
  return x;
}

/** Splits text into lines no wider than `max`. */
export function wrap(text: string, max: number, size: number, font: PDFFont, fonts: Fonts) {
  const lines: string[] = [];
  for (const para of clean(text).split("\n")) {
    let line = "";
    for (const word of para.split(/(\s+)/)) {
      const next = line + word;
      if (line && widthOf(next.trimEnd(), font, size, fonts) > max) {
        lines.push(line.trimEnd());
        line = word.trimStart();
        // Very long words (URLs) are broken by character.
        while (widthOf(line, font, size, fonts) > max && line.length > 1) {
          let cut = line.length - 1;
          while (cut > 1 && widthOf(line.slice(0, cut), font, size, fonts) > max) cut--;
          lines.push(line.slice(0, cut));
          line = line.slice(cut);
        }
      } else line = next;
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

/** Strips inline Markdown (bold, italics, code, links) to plain text. */
export function inline(md: string) {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    // Fill-in blanks: any run of underscores becomes one clear writing blank.
    .replace(/_{2,}/g, "______________")
    .replace(/\*(?=\S)(.+?)(?<=\S)\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/<[^>]+>/g, "");
}

// ── Flowing document with automatic pages ────────────────────────────
export const A4: [number, number] = [595.28, 841.89];

export class Flow {
  page!: PDFPage;
  y = 0;
  readonly left = 54;
  readonly right = A4[0] - 54;
  readonly width = A4[0] - 108;
  private bottom = 70;
  constructor(
    private kit: Kit,
    private onNewPage: (page: PDFPage, first: boolean) => number,
  ) {
    this.newPage(true);
  }
  newPage(first = false) {
    this.page = this.kit.doc.addPage(A4);
    this.y = this.onNewPage(this.page, first);
  }
  ensure(h: number) {
    if (this.y - h < this.bottom) this.newPage();
  }
  gap(h: number) {
    this.y -= h;
  }
  paragraph(text: string, o: { size?: number; font?: PDFFont; color?: RGB; indent?: number; lineHeight?: number; prefix?: string } = {}) {
    const f = this.kit.fonts;
    const size = o.size ?? 11;
    const font = o.font ?? f.regular;
    const indent = o.indent ?? 0;
    const lh = (o.lineHeight ?? 1.55) * size;
    const lines = wrap(text, this.width - indent, size, font, f);
    lines.forEach((line, i) => {
      this.ensure(lh);
      if (i === 0 && o.prefix) drawText(this.page, o.prefix, { x: this.left + indent - 14, y: this.y - size, size, font: f.bold, color: BRAND, fonts: f });
      drawText(this.page, line, { x: this.left + indent, y: this.y - size, size, font, color: o.color, fonts: f });
      this.y -= lh;
    });
  }
}

/** Renders worksheet Markdown: headings, lists, tables, quotes, rules and answer lines. */
export function renderMarkdown(flow: Flow, md: string, fonts: Fonts) {
  const lines = clean(md).replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const line = raw.trim();
    if (!line) {
      flow.gap(6);
      continue;
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      const level = h[1].length;
      const size = level === 1 ? 17 : level === 2 ? 14 : 12;
      flow.gap(level === 1 ? 10 : 8);
      flow.ensure(size * 2.4);
      flow.paragraph(inline(h[2]), { size, font: fonts.bold, color: level <= 2 ? BRAND : INK, lineHeight: 1.35 });
      flow.gap(2);
      continue;
    }
    if (/^(-{3,}|\*{3,})$/.test(line)) {
      flow.ensure(14);
      flow.page.drawLine({ start: { x: flow.left, y: flow.y - 6 }, end: { x: flow.right, y: flow.y - 6 }, thickness: 1, color: LINE });
      flow.gap(14);
      continue;
    }
    // Tables: a header row, a separator row, then body rows.
    if (line.startsWith("|") && i + 1 < lines.length && /^\|?\s*:?-{2,}/.test(lines[i + 1].trim())) {
      const rows: string[][] = [];
      const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => inline(c.trim()));
      rows.push(cells(line));
      i += 2;
      while (i < lines.length && lines[i].trim().startsWith("|")) rows.push(cells(lines[i++]));
      i--;
      drawTable(flow, rows, fonts);
      continue;
    }
    const bullet = /^([-*+]|\d+[.)])\s+(.*)$/.exec(line);
    if (bullet) {
      const depth = Math.min(3, Math.floor((raw.length - raw.trimStart().length) / 2));
      const marker = /\d/.test(bullet[1]) ? bullet[1].replace(")", ".") : "•";
      flow.paragraph(inline(bullet[2]), { indent: 18 + depth * 16 + (marker.length > 2 ? 6 : 0), prefix: marker });
      continue;
    }
    if (line.startsWith(">")) {
      flow.paragraph(inline(line.replace(/^>\s?/, "")), { indent: 14, color: MUTED });
      continue;
    }
    // A line that's mostly underscores is space for the learner to write.
    if (/_{4,}/.test(line) && line.replace(/[_\s]/g, "").length < line.length / 3) {
      flow.ensure(24);
      flow.page.drawLine({ start: { x: flow.left, y: flow.y - 18 }, end: { x: flow.right, y: flow.y - 18 }, thickness: 0.8, color: LINE });
      flow.gap(24);
      continue;
    }
    flow.paragraph(inline(line).replace(/_{4,}/g, "____________"));
  }
}

function drawTable(flow: Flow, rows: string[][], fonts: Fonts) {
  const cols = Math.max(...rows.map((r) => r.length));
  const colW = flow.width / cols;
  const size = 10;
  flow.gap(4);
  rows.forEach((row, ri) => {
    const wrapped = Array.from({ length: cols }, (_, c) => wrap(row[c] ?? "", colW - 12, size, ri === 0 ? fonts.semibold : fonts.regular, fonts));
    const h = Math.max(...wrapped.map((w) => w.length)) * size * 1.45 + 10;
    flow.ensure(h);
    if (ri === 0) flow.page.drawRectangle({ x: flow.left, y: flow.y - h, width: flow.width, height: h, color: hex("#E6F2EF") });
    for (let c = 0; c < cols; c++) {
      flow.page.drawRectangle({ x: flow.left + c * colW, y: flow.y - h, width: colW, height: h, borderColor: LINE, borderWidth: 0.8 });
      wrapped[c].forEach((l, li) => drawText(flow.page, l, { x: flow.left + c * colW + 6, y: flow.y - 6 - size - li * size * 1.45, size, font: ri === 0 ? fonts.semibold : fonts.regular, fonts }));
    }
    flow.gap(h);
  });
  flow.gap(6);
}

/** Small footer on every page: site and page numbers. */
export function footers(kit: Kit, label: string) {
  const pages = kit.doc.getPages();
  pages.forEach((p, i) => {
    p.drawLine({ start: { x: 54, y: 46 }, end: { x: A4[0] - 54, y: 46 }, thickness: 0.6, color: LINE });
    drawText(p, label, { x: 54, y: 32, size: 8.5, font: kit.fonts.regular, color: MUTED, fonts: kit.fonts });
    const t = `Page ${i + 1} of ${pages.length}`;
    drawText(p, t, { x: A4[0] - 54 - kit.fonts.regular.widthOfTextAtSize(t, 8.5), y: 32, size: 8.5, font: kit.fonts.regular, color: MUTED, fonts: kit.fonts });
  });
}

export function pdfResponse(bytes: Uint8Array, fileName: string, inlineView: boolean) {
  const safe = fileName.replace(/[^\w\s.-]+/g, "").trim() || "lucous.pdf";
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${inlineView ? "inline" : "attachment"}; filename="${safe}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
