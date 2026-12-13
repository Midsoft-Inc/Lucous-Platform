import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Minimal, safe Markdown renderer for assignment and Q&A text. Supports
 * headings (#, ##, ###), bullet lists (-, *, •), numbered lists (1.), bold
 * (**text**) and paragraphs. Everything is rendered as React text, never HTML.
 */
type Block = { kind: "h"; level: number; text: string } | { kind: "ul" | "ol"; items: string[]; start: number } | { kind: "p"; text: string };

function parse(src: string): Block[] {
  const blocks: Block[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ kind: "p", text: para.join(" ") });
    para = [];
  };
  for (const raw of src.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const h = /^(#{1,3})\s+(.*)$/.exec(line);
    const ul = /^[-*•]\s+(.*)$/.exec(line);
    const ol = /^(\d+)[.)]\s+(.*)$/.exec(line);
    const last = blocks.at(-1);
    if (h) {
      flush();
      blocks.push({ kind: "h", level: h[1]!.length, text: h[2]! });
    } else if (ul) {
      flush();
      if (last?.kind === "ul" && !para.length) last.items.push(ul[1]!);
      else blocks.push({ kind: "ul", items: [ul[1]!], start: 1 });
    } else if (ol) {
      flush();
      if (last?.kind === "ol") last.items.push(ol[2]!);
      else blocks.push({ kind: "ol", items: [ol[2]!], start: Number(ol[1]) });
    } else para.push(line);
  }
  flush();
  return blocks;
}

function inline(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") && part.length > 4 ? (
      <strong key={i} className="font-semibold text-text">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

export function Markdown({ source, className }: { source: string; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-3 text-sm leading-relaxed text-text/85", className)}>
      {parse(source).map((b, i) => {
        if (b.kind === "h")
          return b.level === 1 ? (
            <h3 key={i} className="text-base font-semibold text-text">
              {inline(b.text)}
            </h3>
          ) : (
            <h4 key={i} className="mt-1 text-[13px] font-semibold uppercase tracking-wider text-primary">
              {inline(b.text)}
            </h4>
          );
        if (b.kind === "ul")
          return (
            <ul key={i} className="flex list-disc flex-col gap-1.5 pl-5 marker:text-primary">
              {b.items.map((t, k) => (
                <li key={k}>{inline(t)}</li>
              ))}
            </ul>
          );
        if (b.kind === "ol")
          return (
            <ol key={i} start={b.start} className="flex list-decimal flex-col gap-2 pl-6 marker:font-semibold marker:text-text">
              {b.items.map((t, k) => (
                <li key={k} className="pl-1">
                  {inline(t)}
                </li>
              ))}
            </ol>
          );
        return <p key={i}>{inline((b as { text: string }).text)}</p>;
      })}
    </div>
  );
}
