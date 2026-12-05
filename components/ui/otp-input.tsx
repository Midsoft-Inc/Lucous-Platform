"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

type OtpInputProps = {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  invalid?: boolean;
  autoFocus?: boolean;
  onComplete?: (value: string) => void;
  "aria-describedby"?: string;
};

/** Segmented one-time-code input with paste, arrow-key and backspace support. */
export function OtpInput({
  value,
  onChange,
  length = 6,
  disabled,
  invalid,
  autoFocus,
  onComplete,
  ...aria
}: OtpInputProps) {
  const refs = React.useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, i) => value[i] ?? "");

  const focus = (i: number) => refs.current[Math.max(0, Math.min(length - 1, i))]?.focus();

  const commit = (next: string) => {
    const clean = next.replace(/\D/g, "").slice(0, length);
    onChange(clean);
    if (clean.length === length) onComplete?.(clean);
  };

  const handleChange = (i: number, raw: string) => {
    const typed = raw.replace(/\D/g, "");
    if (!typed) return;
    if (typed.length > 1) {
      // Autofill / paste into a single box.
      commit(value.slice(0, i) + typed);
      focus(i + typed.length);
      return;
    }
    const chars = digits.slice();
    chars[i] = typed;
    commit(chars.join(""));
    focus(i + 1);
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const chars = digits.slice();
      if (chars[i]) {
        chars[i] = "";
        onChange(chars.join("").slice(0, length));
      } else if (i > 0) {
        chars[i - 1] = "";
        onChange(chars.join(""));
        focus(i - 1);
      }
    } else if (e.key === "ArrowLeft") {
      focus(i - 1);
    } else if (e.key === "ArrowRight") {
      focus(i + 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (pasted) {
      commit(pasted);
      focus(pasted.length);
    }
  };

  return (
    <div className="flex w-full max-w-[22rem] gap-1.5 sm:gap-2.5" role="group" aria-label="One-time code" onPaste={handlePaste}>
      {digits.map((d, i) => (
        <input
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          pattern="[0-9]*"
          maxLength={length}
          value={d}
          disabled={disabled}
          autoFocus={autoFocus && i === 0}
          aria-label={`Digit ${i + 1}`}
          aria-invalid={invalid || undefined}
          aria-describedby={aria["aria-describedby"]}
          onChange={(e) => handleChange(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onFocus={(e) => e.target.select()}
          className={cn(
            // Boxes share the row width, so six fit on any phone while staying large on desktop.
            "aspect-square h-auto min-w-0 flex-1 rounded-xl border border-border bg-surface text-center font-mono text-xl font-semibold text-text caret-primary transition-[border-color,box-shadow,background-color] duration-150 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/15 focus-visible:ring-offset-0 disabled:opacity-60 sm:text-2xl",
            d && "border-primary/40 bg-primary-soft/30",
            invalid && "border-danger",
          )}
        />
      ))}
    </div>
  );
}
