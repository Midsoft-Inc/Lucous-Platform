import Link from "next/link";
import { cn } from "@/lib/utils";

/** Lucous wordmark: a gradient orb + serif wordmark. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("relative inline-flex size-8 items-center justify-center rounded-[10px] bg-brand shadow-[0_6px_16px_-4px_rgb(109_40_217/0.6)]", className)}>
      <span className="absolute inset-[28%] rounded-full border-[3px] border-white" />
      <span className="absolute right-[18%] top-[18%] size-1.5 rounded-full bg-white" />
    </span>
  );
}

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2 rounded-full", className)} aria-label="Lucous home">
      <LogoMark />
      <span className="text-[22px] font-bold leading-none tracking-tight">Lucous</span>
    </Link>
  );
}
