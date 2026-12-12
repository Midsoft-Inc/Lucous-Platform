"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Shared UI pieces for the science and higher-maths 3D engines. */

export type V3 = [number, number, number];

export function useLatest<T>(v: T) {
  const r = useRef(v);
  r.current = v;
  return r;
}

/** Controls strip under a scene. */
export function Controls({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("mt-3 flex flex-col gap-2", className)}>{children}</div>;
}

export function CheckButton({ onClick, disabled, children = "Check", className }: { onClick: () => void; disabled?: boolean; children?: ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#EA580C] to-[#F97316] px-5 text-sm font-bold text-white shadow-[0_4px_0_#9A3412] transition active:translate-y-0.5 active:shadow-[0_2px_0_#9A3412] disabled:opacity-50 sm:h-12 sm:px-6 sm:text-base",
        className,
      )}
    >
      {children}
    </button>
  );
}

/** Small pill button used for tools, tabs and palettes. */
export function Pill({
  children,
  onClick,
  active,
  disabled,
  tone = "orange",
  className,
  label,
}: {
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  tone?: "orange" | "green" | "sky" | "ink";
  className?: string;
  label?: string;
}) {
  const on = {
    orange: "bg-[#EA580C] text-white ring-[#EA580C]",
    green: "bg-[#16A34A] text-white ring-[#16A34A]",
    sky: "bg-[#0284C7] text-white ring-[#0284C7]",
    ink: "bg-[#1C1917] text-white ring-[#1C1917]",
  }[tone];
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      aria-pressed={active}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold ring-1 transition active:scale-95 disabled:opacity-40 sm:text-sm",
        active ? on : "bg-white text-[#1C1917] ring-[#FED7AA] hover:bg-[#FFF7ED]",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function PillRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap items-center gap-1.5", className)}>{children}</div>;
}

/** A labelled reading, e.g. "Speed 3.2 m/s". */
export function Readout({ label, value, tone }: { label: string; value: ReactNode; tone?: "good" | "bad" }) {
  return (
    <span className={cn("inline-flex items-baseline gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs ring-1 ring-[#FFEDD5] sm:text-sm", tone === "good" && "bg-[#DCFCE7] ring-[#86EFAC]", tone === "bad" && "bg-[#FEE2E2] ring-[#FCA5A5]")}>
      <span className="text-[#78716C]">{label}</span>
      <span className="font-bold tabular-nums text-[#1C1917]">{value}</span>
    </span>
  );
}

/** Message line under a scene. */
export function Note({ children, tone }: { children: ReactNode; tone?: "good" | "bad" | "info" }) {
  return (
    <p
      className={cn(
        "rounded-xl px-3 py-2 text-sm leading-snug",
        tone === "good" ? "bg-[#DCFCE7] text-[#166534]" : tone === "bad" ? "bg-[#FEE2E2] text-[#991B1B]" : "bg-[#FFF7ED] text-[#7C2D12]",
      )}
    >
      {children}
    </p>
  );
}

/** Flat round floor. */
export function Floor({ color = "#FED7AA", radius = 40 }: { color?: string; radius?: number }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[radius, 48]} />
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  );
}

/** Lab bench top. */
export function Bench({ w = 9, d = 3.2, y = 0, color = "#E7D3B8" }: { w?: number; d?: number; y?: number; color?: string }) {
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, -0.15, 0]} receiveShadow castShadow>
        <boxGeometry args={[w, 0.3, d]} />
        <meshStandardMaterial color={color} roughness={0.8} />
      </mesh>
      <mesh position={[0, -0.32, 0]}>
        <boxGeometry args={[w + 0.1, 0.06, d + 0.1]} />
        <meshStandardMaterial color="#A8A29E" />
      </mesh>
    </group>
  );
}

export const round1 = (n: number) => Math.round(n * 10) / 10;
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
