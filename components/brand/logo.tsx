/* eslint-disable @next/next/no-img-element -- small static brand image; next/image adds nothing here */
import Link from "next/link";
import { cn } from "@/lib/utils";

/** The logo artwork (mark + wordmark) is 1200 × 348 (about 3.45 : 1). */
const W = 1200;
const H = 348;

type Variant = "color" | "white";

/** The Lucous wordmark image. `white` is for dark or coloured backgrounds. */
export function LogoImage({ variant = "color", className }: { variant?: Variant; className?: string }) {
  return (
    <img
      src={variant === "white" ? "/brand/lucous-logo-white.png" : "/brand/lucous-logo.png"}
      alt="Lucous"
      width={W}
      height={H}
      draggable={false}
      className={cn("block h-7 w-auto max-w-none shrink-0 select-none sm:h-8", className)}
    />
  );
}

/** Compact logo for tight headers (course player, tests, invoices). */
export function LogoMark({ className, variant }: { className?: string; variant?: Variant }) {
  return <LogoImage variant={variant} className={cn("h-6 sm:h-7", className)} />;
}

/** The Lucous logo, linking home. */
export function Logo({ href = "/", className, variant }: { href?: string; className?: string; variant?: Variant }) {
  return (
    <Link href={href} className={cn("inline-flex shrink-0 items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2", className)} aria-label="Lucous home">
      <LogoImage variant={variant} />
    </Link>
  );
}
