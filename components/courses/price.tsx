import { cn, formatINR } from "@/lib/utils";

type Props = { price: number; discountPrice: number | null; size?: "md" | "lg"; className?: string };

/** Course price as listed. GST is added only at the payment step (see EnrollStepper). */
export function Price({ price, discountPrice, size = "md", className }: Props) {
  const discounted = discountPrice != null && discountPrice < price;
  const final = discounted ? discountPrice! : price;
  const off = discounted ? Math.round(((price - final) / price) * 100) : 0;
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={cn("font-bold tabular-nums tracking-tight", size === "lg" ? "text-3xl" : "text-lg")}>{final === 0 ? "Free" : formatINR(final)}</span>
      {discounted && (
        <>
          <span className="text-sm text-muted line-through">{formatINR(price)}</span>
          <span className="rounded-md bg-success-soft px-1.5 py-0.5 text-[11px] font-semibold text-success">{off}% off</span>
        </>
      )}
    </div>
  );
}
