import * as React from "react";
import { Flame, Award } from "lucide-react";
import { cn } from "@/lib/utils";
import { levelFromXp } from "@/lib/levels";

export function XpBar({ xp, compact, className }: { xp: number; compact?: boolean; className?: string }) {
  const { level, intoLevel, needed } = levelFromXp(xp);
  const pct = Math.round((intoLevel / needed) * 100);
  return (
    <div className={cn("w-full", className)}>
      {compact ? (
        <p className="mb-1.5 tabular-nums">
          {intoLevel} / {needed} XP to level {level + 1}
        </p>
      ) : (
        <div className="mb-2 flex items-baseline justify-between text-sm">
          <span className="font-medium">Level {level}</span>
          <span className="tabular-nums text-muted">
            {intoLevel} / {needed} XP
          </span>
        </div>
      )}
      <div
        className={cn("w-full overflow-hidden rounded-full bg-text/[0.06]", compact ? "h-1.5" : "h-2.5")}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Level ${level} progress`}
      >
        <div className="h-full rounded-full bg-brand transition-[width] duration-700 ease-out" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function LevelRing({ xp, size = 88, className }: { xp: number; size?: number; className?: string }) {
  const { level, intoLevel, needed } = levelFromXp(xp);
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - intoLevel / needed);
  const id = React.useId();
  return (
    <div className={cn("relative inline-flex", className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#EA580C" />
            <stop offset="60%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#16A34A" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-text/[0.07]" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[10px] uppercase tracking-widest text-muted">Level</span>
        <span className="text-xl font-bold leading-none tabular-nums">{level}</span>
      </div>
      <span className="sr-only">
        Level {level}, {intoLevel} of {needed} XP to the next level
      </span>
    </div>
  );
}

export function StreakFlame({ days, className }: { days: number; className?: string }) {
  const active = days > 0;
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-medium",
        active ? "border-primary/20 bg-primary-soft text-primary" : "border-border bg-surface text-muted",
        className,
      )}
      aria-label={`${days}-day streak`}
    >
      <Flame className={cn("size-4", active && "animate-flicker fill-primary/30")} aria-hidden />
      <span className="tabular-nums">{days}</span>
      <span className="font-normal opacity-80">day{days === 1 ? "" : "s"}</span>
    </div>
  );
}

export function BadgeMedal({
  name,
  description,
  earned = true,
  className,
}: {
  name: string;
  description?: string;
  earned?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2 text-center", !earned && "opacity-40 grayscale", className)}>
      <div
        className={cn(
          "relative flex size-14 items-center justify-center rounded-full",
          earned ? "bg-brand p-[2px] shadow-soft" : "bg-border p-[2px]",
        )}
      >
        <div className="flex size-full items-center justify-center rounded-full bg-surface">
          <Award className={cn("size-6", earned ? "text-primary" : "text-muted")} aria-hidden />
        </div>
      </div>
      <div>
        <p className="text-sm font-medium leading-tight">{name}</p>
        {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      </div>
    </div>
  );
}
