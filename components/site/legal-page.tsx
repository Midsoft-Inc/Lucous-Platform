import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container } from "@/components/ui/misc";

type Props = { title: string; updatedAt?: Date | string | null; text: string };

/**
 * Renders admin-editable plain text safely (no HTML): blank lines separate
 * paragraphs, and lines starting with "## " become headings.
 */
export function LegalPage({ title, updatedAt, text }: Props) {
  const blocks = text
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .filter(Boolean);

  return (
    <section className="relative isolate -mt-[72px] overflow-hidden pt-[72px]">
      <GlowBlobs variant="subtle" />
      <Container className="max-w-3xl py-16 sm:py-20">
        <h1 className="font-serif text-5xl tracking-tight sm:text-6xl">{title}</h1>
        {updatedAt && (
          <p className="mt-3 text-sm text-muted">
            Last updated {new Intl.DateTimeFormat("en-IN", { dateStyle: "long" }).format(new Date(updatedAt))}
          </p>
        )}
        <div className="mt-10 flex flex-col gap-4 leading-relaxed text-text/80">
          {blocks.map((block, i) => {
            const lines = block.split("\n");
            const heading = lines[0]!.startsWith("## ") ? lines[0]!.slice(3) : null;
            const body = heading ? lines.slice(1).join(" ") : lines.join(" ");
            return (
              <div key={i}>
                {heading && <h2 className="mb-2 mt-6 font-serif text-2xl text-text">{heading}</h2>}
                {body && <p>{body}</p>}
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
