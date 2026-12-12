/**
 * Minimal single-page PDF writer (Helvetica, A4) for seed worksheets.
 * Produces a valid PDF 1.4 file with a correct xref table.
 */
type Line = { text: string; size?: number; bold?: boolean; gap?: number };

function esc(text: string) {
  // WinAnsi-safe: replace non-Latin-1 characters, escape PDF string delimiters.
  return text
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—−]/g, "-")
    .replace(/×/g, "x")
    .replace(/÷/g, "/")
    .replace(/…/g, "...")
    .replace(/₹/g, "Rs. ")
    .replace(/→/g, "->")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/√/g, "sqrt")
    .replace(/π/g, "pi")
    .replace(/°/g, " deg")
    .replace(/θ/g, "theta")
    .replace(/≤/g, "<=")
    .replace(/≥/g, ">=")
    .replace(/≠/g, "!=")
    .replace(/∩/g, " intersection ")
    .replace(/∪/g, " union ")
    .replace(/∈/g, " in ")
    .replace(/Δ/g, "Delta ")
    .replace(/[₀-₉]/g, (d) => String(d.charCodeAt(0) - 0x2080))
    .replace(/[⁺]/g, "+")
    .replace(/[⁻]/g, "-")
    .replace(/[•·]/g, "-")
    .replace(/[^\x20-\x7E]/g, "?")
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrap(text: string, max: number) {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let line = "";
  for (const w of words) {
    if ((line + " " + w).trim().length > max) {
      out.push(line.trim());
      line = w;
    } else line += ` ${w}`;
  }
  if (line.trim()) out.push(line.trim());
  return out;
}

export function makeWorksheetPdf(title: string, subtitle: string, instructions: string, questions: string[]): Buffer {
  const lines: Line[] = [
    { text: "Lucous", size: 12, bold: true, gap: 26 },
    { text: title, size: 22, bold: true, gap: 22 },
    { text: subtitle, size: 11, gap: 30 },
    { text: "Instructions", size: 13, bold: true, gap: 18 },
    ...wrap(instructions, 88).map((t) => ({ text: t, size: 11, gap: 15 })),
    { text: "", gap: 18 },
    ...questions.flatMap((q, i) => [
      ...wrap(`${i + 1}. ${q}`, 88).map((t) => ({ text: t, size: 12, gap: 16 })),
      { text: "______________________________________________________________", size: 11, gap: 28 },
    ]),
    { text: "Name: ____________________    Learner ID: ____________________", size: 11, gap: 0 },
  ];

  let y = 800;
  const ops: string[] = [];
  for (const l of lines) {
    if (l.text) ops.push(`BT /${l.bold ? "F2" : "F1"} ${l.size ?? 11} Tf 56 ${y} Td (${esc(l.text)}) Tj ET`);
    y -= l.gap ?? 14;
    if (y < 60) break;
  }
  // Brand accent bar
  ops.unshift("0.918 0.345 0.047 rg 0 836 595 6 re f 0 0 0 rg");
  const content = ops.join("\n");

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>",
    `<< /Length ${Buffer.byteLength(content, "latin1")} >>\nstream\n${content}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  ];

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((obj, i) => {
    offsets.push(Buffer.byteLength(pdf, "latin1"));
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });
  const xref = Buffer.byteLength(pdf, "latin1");
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf, "latin1");
}
