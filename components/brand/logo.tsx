import Link from "next/link";
import { cn } from "@/lib/utils";

/** Compact text logo for tight headers (course player, tests). */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn("text-lg font-extrabold leading-none tracking-[-0.03em] text-primary", className)} aria-label="Lucous">
      Lucous
    </span>
  );
}

/** The Lucous wordmark: text only, no icon. */
export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center rounded-lg text-[1.375rem] font-extrabold leading-none tracking-[-0.035em] text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        className,
      )}
      aria-label="Lucous home"
    >
      Lucous
    </Link>
  );
}
