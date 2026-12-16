/* eslint-disable @next/next/no-img-element -- tiny static brand mark */
import { cn } from "@/lib/utils";

/**
 * The Lucous loading animation: the brand mark breathing inside a spinning
 * ring of brand colours, with a shimmering bar. Pure CSS, so it shows
 * instantly (even before any JavaScript has loaded).
 */
export function BrandLoader({ label = "Loading", fullScreen, className }: { label?: string; fullScreen?: boolean; className?: string }) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className={cn("flex w-full flex-col items-center justify-center gap-5", fullScreen ? "min-h-dvh bg-bg" : "min-h-[60vh] py-16", className)}>
      <div className="relative size-24">
        <span aria-hidden className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,#027F6D,#22C55E,#F59E0B,#F97316,#027F6D)] [mask:radial-gradient(farthest-side,transparent_calc(100%-5px),#000_calc(100%-4px))] motion-safe:animate-[spin_1.1s_linear_infinite]" />
        <span aria-hidden className="absolute inset-3 rounded-full bg-primary/10 motion-safe:animate-ping" style={{ animationDuration: "1.8s" }} />
        <span className="absolute inset-[18px] flex items-center justify-center rounded-full bg-surface shadow-lift">
          <img src="/brand/lucous-mark.png" alt="" width={190} height={256} className="h-9 w-auto motion-safe:animate-[brand-breathe_1.6s_ease-in-out_infinite]" />
        </span>
      </div>
      <div className="flex flex-col items-center gap-2.5">
        <div className="h-1.5 w-40 overflow-hidden rounded-full bg-border">
          <span className="block h-full w-1/2 rounded-full bg-gradient-to-r from-[#027F6D] via-[#22C55E] to-[#F59E0B] motion-safe:animate-[brand-slide_1.2s_ease-in-out_infinite]" />
        </div>
        <p className="flex items-center gap-1 text-sm font-medium text-muted">
          {label}
          <span className="inline-flex gap-0.5" aria-hidden>
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1 rounded-full bg-primary motion-safe:animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </span>
        </p>
      </div>
    </div>
  );
}
