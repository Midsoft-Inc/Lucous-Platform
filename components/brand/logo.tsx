import Link from "next/link";
import { cn } from "@/lib/utils";

/** Lucous mark: an orange tile with a play glyph (learn by playing) and a green "go" dot. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative inline-flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-brand shadow-[0_4px_12px_-4px_rgb(234_88_12/0.7)]", className)}>
      <svg viewBox="0 0 24 24" className="size-[55%] translate-x-[1px]" fill="none">
        <path d="M8 5.5v13a1 1 0 0 0 1.53.85l10.4-6.5a1 1 0 0 0 0-1.7L9.53 4.65A1 1 0 0 0 8 5.5Z" fill="#fff" />
      </svg>
      <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-bg bg-[#16A34A]" />
    </span>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50", className)} aria-label="Lucous home">
      <LogoMark />
      <span className="text-xl font-bold leading-none tracking-[-0.02em]">Lucous</span>
    </Link>
  );
}
