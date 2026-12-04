import { Container } from "@/components/ui/misc";
import { PageHero } from "./page-hero";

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
    <>
      <PageHero
        eyebrow="Legal"
        title={title}
        description={updatedAt ? `Last updated ${new Intl.DateTimeFormat("en-IN", { dateStyle: "long" }).format(new Date(updatedAt))}` : undefined}
      />
      <section className="section pt-12 sm:pt-14">
        <Container>
          <article className="surface-card mx-auto max-w-3xl p-6 sm:p-10">
            <div className="flex flex-col gap-4 text-[15px] leading-7 text-text/80">
              {blocks.map((block, i) => {
                const lines = block.split("\n");
                const heading = lines[0]!.startsWith("## ") ? lines[0]!.slice(3) : null;
                const body = heading ? lines.slice(1).join(" ") : lines.join(" ");
                return (
                  <div key={i}>
                    {heading && <h2 className="mb-2 mt-4 text-lg font-semibold text-text first:mt-0">{heading}</h2>}
                    {body && <p>{body}</p>}
                  </div>
                );
              })}
            </div>
          </article>
        </Container>
      </section>
    </>
  );
}
