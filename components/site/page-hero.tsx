import type { ReactNode } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { GlowBlobs } from "@/components/ui/glow-blobs";
import { Container } from "@/components/ui/misc";

type Props = {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  align?: "left" | "center";
  /** Optional photo shown beside the heading on larger screens. */
  image?: { src: string; alt: string };
  className?: string;
};

/** Standard header band for every website sub-page: same height, type and spacing everywhere. */
export function PageHero({ eyebrow, title, description, children, align = "left", image, className }: Props) {
  const heading = (
    <div className={cn(align === "center" && !image && "flex flex-col items-center text-center")}>
      {eyebrow && (
        <span className="t-eyebrow inline-flex items-center gap-2">
          <span className="h-px w-6 bg-accent" aria-hidden />
          {eyebrow}
        </span>
      )}
      <h1 className="t-h1 mt-2.5 max-w-3xl sm:mt-3">{title}</h1>
      {description && <p className="t-lead mt-3 max-w-2xl sm:mt-4">{description}</p>}
    </div>
  );
  return (
    <section className={cn("relative isolate -mt-16 overflow-hidden border-b border-border pt-16", className)}>
      <GlowBlobs variant="subtle" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-dots opacity-40 [mask-image:radial-gradient(ellipse_at_top,#000_20%,transparent_70%)]" />
      <Container className={cn("animate-fade-up py-9 sm:py-16", align === "center" && !image && "flex flex-col items-center text-center")}>
        {image ? (
          <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14">
            {heading}
            <div className="relative mx-auto w-full max-w-[520px]">
              <div aria-hidden className="absolute -right-3 -top-3 h-3/4 w-2/3 rotate-3 rounded-[2rem] bg-accent-soft sm:-right-5 sm:-top-5" />
              <div aria-hidden className="absolute -bottom-4 -left-4 size-24 rounded-full bg-primary-soft sm:size-32" />
              <div className="relative aspect-[3/2] overflow-hidden rounded-[1.75rem] border-4 border-surface shadow-pop">
                <Image src={image.src} alt={image.alt} fill priority sizes="(min-width: 1024px) 520px, 92vw" className="object-cover" />
              </div>
            </div>
          </div>
        ) : (
          heading
        )}
        {children && <div className="mt-6 w-full sm:mt-8">{children}</div>}
      </Container>
    </section>
  );
}
