import { cn, formatINR } from "@/lib/utils";

type Props = { price: number; discountPrice: number | null; size?: "md" | "lg"; className?: string };

export function Price({ price, discountPrice, size = "md", className }: Props) {
  const discounted = discountPrice != null && discountPrice < price;
  const final = discounted ? discountPrice! : price;
  const off = discounted ? Math.round(((price - final) / price) * 100) : 0;
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={cn("font-serif tracking-tight", size === "lg" ? "text-5xl" : "text-2xl")}>
        {final === 0 ? "Free" : formatINR(final)}
      </span>
      {discounted && (
        <>
          <span className="text-sm text-muted line-through">{formatINR(price)}</span>
          <span className="text-xs font-medium text-success">{off}% off</span>
        </>
      )}
    </div>
  );
}
