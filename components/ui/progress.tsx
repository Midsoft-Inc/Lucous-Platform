"use client";

import * as React from "react";
import * as ProgressPrimitive from "@radix-ui/react-progress";
import { cn } from "@/lib/utils";

type ProgressProps = React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> & {
  value: number;
  tone?: "brand" | "primary" | "accent" | "success";
  size?: "sm" | "md";
};

const tones = {
  brand: "bg-brand",
  primary: "bg-primary",
  accent: "bg-accent",
  success: "bg-success",
};

const Progress = React.forwardRef<React.ElementRef<typeof ProgressPrimitive.Root>, ProgressProps>(
  ({ className, value, tone = "brand", size = "md", ...props }, ref) => {
    const pct = Math.max(0, Math.min(100, value));
    return (
      <ProgressPrimitive.Root
        ref={ref}
        value={pct}
        className={cn("relative w-full overflow-hidden rounded-full bg-text/[0.06]", size === "sm" ? "h-1.5" : "h-2.5", className)}
        {...props}
      >
        <ProgressPrimitive.Indicator
          className={cn("h-full rounded-full transition-[width] duration-700 ease-out", tones[tone])}
          style={{ width: `${pct}%` }}
        />
      </ProgressPrimitive.Root>
    );
  },
);
Progress.displayName = "Progress";

export { Progress };
