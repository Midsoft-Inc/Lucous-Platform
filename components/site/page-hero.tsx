import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container } from "@/components/ui/misc";

type Props = {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  align?: "left" | "center";
  className?: string;
};

/** Standard header band for every website sub-page: same height, type and spacing everywhere. */
export function PageHero({ eyebrow, title, description, children, align = "left", className }: Props) {
  return (
    <section className={cn("relative isolate -mt-16 overflow-hidden border-b border-border pt-16", className)}>
      <GlowBlobs variant="subtle" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-dots opacity-40 [mask-image:radial-gradient(ellipse_at_top,#000_20%,transparent_70%)]" />
      <Container className={cn("animate-fade-up py-9 sm:py-16", align === "center" && "flex flex-col items-center text-center")}>
        {eyebrow && (
          <span className="t-eyebrow inline-flex items-center gap-2">
            <span className="h-px w-6 bg-primary" aria-hidden />
            {eyebrow}
          </span>
        )}
        <h1 className="t-h1 mt-2.5 max-w-3xl sm:mt-3">{title}</h1>
        {description && <p className="t-lead mt-3 max-w-2xl sm:mt-4">{description}</p>}
        {children && <div className="mt-6 w-full sm:mt-8">{children}</div>}
      </Container>
    </section>
  );
}
