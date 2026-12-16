/** Draws the Lucous certificate of completion (A4 landscape). */
import { degrees, rgb } from "pdf-lib";
import type { CertificateView } from "@/services/certificates";
import { BRAND, createKit, drawText, hex, MUTED, widthOf, wrap, type Fonts } from "./kit";

const GOLD = hex("#B8892B");
const GOLD_SOFT = hex("#E9D9A6");
const CREAM = hex("#FFFDF6");
const TEAL = hex("#0E9F8A");
const INK = hex("#1C1917");

/** The signature used on every certificate (a fixed hand-drawn stroke). */
const SIGNATURE =
  "M2 34 C8 8 22 2 24 20 C26 38 14 48 12 40 C10 30 30 18 40 24 C48 29 44 40 52 36 C60 32 60 20 68 22 C76 24 70 38 80 34 C90 30 92 16 100 20 C108 24 102 36 112 32 C124 27 128 14 140 18 C150 21 146 32 158 28 C170 24 176 12 192 16 M150 40 C170 38 196 34 222 30";

export async function renderCertificate(c: CertificateView, verifyUrl: string) {
  const kit = await createKit(`Certificate ${c.number}`);
  const { doc, fonts, logo } = kit;
  const W = 841.89;
  const H = 595.28;
  const page = doc.addPage([W, H]);
  const cx = W / 2;
  const centered = (text: string, y: number, size: number, font = fonts.regular, color = INK, spacing = 0) => {
    if (spacing) return spaced(page, text, cx, y, size, font, color, spacing, fonts);
    drawText(page, text, { x: cx - widthOf(text, font, size, fonts) / 2, y, size, font, color, fonts });
  };

  // Paper and corner art
  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: CREAM });
  page.drawSvgPath("M0 0 L210 0 L0 150 Z", { x: 0, y: H, color: BRAND });
  page.drawSvgPath("M0 0 L130 0 L0 95 Z", { x: 0, y: H, color: TEAL, opacity: 0.85 });
  page.drawSvgPath("M0 120 L170 120 L170 0 Z", { x: W - 170, y: 120, color: BRAND });
  page.drawSvgPath("M0 74 L104 74 L104 0 Z", { x: W - 104, y: 74, color: GOLD, opacity: 0.9 });
  // Faint watermark mark in the middle
  page.drawCircle({ x: cx, y: H / 2 - 10, size: 150, borderColor: BRAND, borderWidth: 14, opacity: 0, borderOpacity: 0.035 });

  // Frames
  page.drawRectangle({ x: 22, y: 22, width: W - 44, height: H - 44, borderColor: BRAND, borderWidth: 3 });
  page.drawRectangle({ x: 32, y: 32, width: W - 64, height: H - 64, borderColor: GOLD, borderWidth: 1.2 });
  for (const [x, y] of [[32, 32], [W - 32, 32], [32, H - 32], [W - 32, H - 32]]) {
    page.drawRectangle({ x: x - 6, y: y - 6, width: 12, height: 12, color: GOLD, rotate: degrees(45), borderColor: CREAM, borderWidth: 1.5 });
  }

  // Logo and heading
  const logoH = 40;
  const logoW = (logo.width / logo.height) * logoH;
  page.drawImage(logo, { x: cx - logoW / 2, y: H - 106, width: logoW, height: logoH });
  centered("CERTIFICATE", H - 160, 38, fonts.bold, BRAND, 7);
  centered("OF COMPLETION", H - 188, 13, fonts.semibold, GOLD, 6);
  ornament(page, cx, H - 206);

  centered("This is proudly presented to", H - 240, 12.5, fonts.regular, MUTED);
  const nameSize = fitSize(c.studentName, fonts.bold, 40, W - 220, fonts);
  centered(c.studentName, H - 292, nameSize, fonts.bold, INK);
  page.drawLine({ start: { x: cx - 190, y: H - 306 }, end: { x: cx + 190, y: H - 306 }, thickness: 1.2, color: GOLD });

  centered("for successfully completing the course", H - 334, 12.5, fonts.regular, MUTED);
  const titleLines = wrap(c.courseTitle, W - 260, 21, fonts.bold, fonts).slice(0, 2);
  titleLines.forEach((line, i) => centered(line, H - 368 - i * 26, 21, fonts.bold, BRAND));
  const afterTitle = H - 368 - (titleLines.length - 1) * 26;
  centered(`and passing the final test with a score of ${c.percent}%${c.grade ? `  ·  Class ${c.grade}` : ""}`, afterTitle - 28, 11.5, fonts.semibold, INK);

  // Bottom row: date · seal · signature
  const rowY = 112;
  const issued = new Date(c.issuedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
  const leftX = 190;
  drawText(page, issued, { x: leftX - widthOf(issued, fonts.semibold, 13, fonts) / 2, y: rowY + 10, size: 13, font: fonts.semibold, color: INK, fonts });
  page.drawLine({ start: { x: leftX - 90, y: rowY }, end: { x: leftX + 90, y: rowY }, thickness: 1, color: INK });
  drawText(page, "Date of issue", { x: leftX - widthOf("Date of issue", fonts.regular, 10, fonts) / 2, y: rowY - 16, size: 10, font: fonts.regular, color: MUTED, fonts });

  seal(page, cx, rowY + 6, fonts);

  const rightX = W - 190;
  page.drawSvgPath(SIGNATURE, { x: rightX - 120, y: rowY + 58, borderColor: hex("#1E3A8A"), borderWidth: 1.6, scale: 1.08 });
  page.drawLine({ start: { x: rightX - 90, y: rowY }, end: { x: rightX + 90, y: rowY }, thickness: 1, color: INK });
  drawText(page, "Academic Director", { x: rightX - widthOf("Academic Director", fonts.semibold, 10.5, fonts) / 2, y: rowY - 16, size: 10.5, font: fonts.semibold, color: INK, fonts });
  drawText(page, "Lucous", { x: rightX - widthOf("Lucous", fonts.regular, 9.5, fonts) / 2, y: rowY - 30, size: 9.5, font: fonts.regular, color: MUTED, fonts });

  // Certificate number and verification
  const foot = `Certificate No. ${c.number}   ·   Verify at ${verifyUrl}`;
  drawText(page, foot, { x: cx - widthOf(foot, fonts.regular, 9, fonts) / 2, y: 46, size: 9, font: fonts.regular, color: MUTED, fonts });

  return doc.save();
}

/** Text with letter spacing, centred on `cx`. */
function spaced(page: import("pdf-lib").PDFPage, text: string, cx: number, y: number, size: number, font: import("pdf-lib").PDFFont, color: ReturnType<typeof rgb>, spacing: number, fonts: Fonts) {
  const widths = [...text].map((ch) => font.widthOfTextAtSize(ch, size));
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (text.length - 1);
  let x = cx - total / 2;
  [...text].forEach((ch, i) => {
    drawText(page, ch, { x, y, size, font, color, fonts });
    x += widths[i] + spacing;
  });
}

function fitSize(text: string, font: import("pdf-lib").PDFFont, max: number, width: number, fonts: Fonts) {
  let size = max;
  while (size > 18 && widthOf(text, font, size, fonts) > width) size -= 1;
  return size;
}

function ornament(page: import("pdf-lib").PDFPage, cx: number, y: number) {
  page.drawLine({ start: { x: cx - 120, y }, end: { x: cx - 14, y }, thickness: 1, color: GOLD });
  page.drawLine({ start: { x: cx + 14, y }, end: { x: cx + 120, y }, thickness: 1, color: GOLD });
  page.drawRectangle({ x: cx - 5, y: y - 5, width: 10, height: 10, color: GOLD, rotate: degrees(45) });
}

function seal(page: import("pdf-lib").PDFPage, x: number, y: number, fonts: Fonts) {
  // Ribbons
  page.drawSvgPath("M0 0 L18 0 L18 46 L9 38 L0 46 Z", { x: x - 24, y: y - 18, color: BRAND });
  page.drawSvgPath("M0 0 L18 0 L18 46 L9 38 L0 46 Z", { x: x + 6, y: y - 18, color: TEAL });
  // Scalloped gold rim
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    page.drawCircle({ x: x + Math.cos(a) * 44, y: y + 18 + Math.sin(a) * 44, size: 6, color: GOLD });
  }
  page.drawCircle({ x, y: y + 18, size: 44, color: GOLD });
  page.drawCircle({ x, y: y + 18, size: 37, color: BRAND });
  page.drawCircle({ x, y: y + 18, size: 31, borderColor: GOLD_SOFT, borderWidth: 1, borderDashArray: [2, 2] });
  const t1 = "LUCOUS";
  drawText(page, t1, { x: x - widthOf(t1, fonts.bold, 12, fonts) / 2, y: y + 20, size: 12, font: fonts.bold, color: rgb(1, 1, 1), fonts });
  const t2 = "CERTIFIED";
  drawText(page, t2, { x: x - widthOf(t2, fonts.semibold, 7.5, fonts) / 2, y: y + 9, size: 7.5, font: fonts.semibold, color: GOLD_SOFT, fonts });
  page.drawSvgPath("M0 4 L1.5 1.2 L4.5 1 L2.2 -1 L3 -4 L0 -2.4 L-3 -4 L-2.2 -1 L-4.5 1 L-1.5 1.2 Z", { x, y: y + 40, color: GOLD_SOFT, scale: 1.4 });
}
