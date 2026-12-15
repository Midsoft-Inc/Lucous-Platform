import { cn } from "@/lib/utils";

type GlowBlobsProps = {
  className?: string;
  /** "hero" = large drifting pair; "subtle" = one soft glow for empty states/cards. */
  variant?: "hero" | "subtle";
};

/**
 * Soft, blurred, low-opacity orange→peach→indigo glow. Pure CSS animation, so it
 * works in Server Components and stops automatically under prefers-reduced-motion.
 */
export function GlowBlobs({ className, variant = "hero" }: GlowBlobsProps) {
  if (variant === "subtle") {
    return (
      <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}>
        <div className="absolute left-1/2 top-0 size-[420px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-brand opacity-[0.14] blur-[90px] animate-drift-slow" />
      </div>
    );
  }
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}>
      <div className="absolute -left-24 top-[-10%] size-[520px] rounded-full bg-[rgb(var(--glow-1))] opacity-[0.14] blur-[120px] animate-drift sm:size-[640px] dark:opacity-[0.10]" />
      <div className="absolute right-[-10%] top-[10%] size-[480px] rounded-full bg-[rgb(var(--glow-2))] opacity-[0.10] blur-[120px] animate-drift-slow sm:size-[600px] dark:opacity-[0.08]" />
      <div className="absolute bottom-[-20%] left-1/3 size-[420px] rounded-full bg-[rgb(var(--glow-3))] opacity-[0.14] blur-[120px] animate-drift dark:opacity-[0.06]" />
    </div>
  );
}
