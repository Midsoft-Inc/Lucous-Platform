import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold tracking-[-0.005em] transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-ink text-ink-fg shadow-[0_1px_2px_rgb(28_25_23/0.08),inset_0_1px_0_rgb(255_255_255/0.15)] hover:-translate-y-px hover:bg-ink/90 hover:shadow-glow",
        gradient: "bg-brand text-white shadow-[0_1px_2px_rgb(28_25_23/0.08),inset_0_1px_0_rgb(255_255_255/0.2)] hover:-translate-y-px hover:shadow-glow hover:brightness-105",
        brand: "bg-primary text-primary-fg hover:-translate-y-px hover:bg-primary/90 hover:shadow-glow",
        success: "bg-success text-white hover:-translate-y-px hover:bg-success/90",
        secondary: "border border-border bg-surface text-text shadow-[0_1px_2px_rgb(28_25_23/0.04)] hover:border-text/20 hover:bg-surface-2",
        outline: "border border-text/15 bg-transparent text-text hover:bg-text/5",
        ghost: "text-text hover:bg-text/5",
        soft: "bg-primary-soft text-primary hover:bg-primary-soft/70",
        danger: "bg-danger text-white hover:bg-danger/90",
        link: "rounded-none px-0 text-primary underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-3.5 text-[13px]",
        md: "h-11 px-4 text-sm sm:h-10",
        lg: "h-12 px-6 text-[15px]",
        icon: "size-10",
        "icon-sm": "size-8 rounded-lg",
      },
      block: { true: "w-full" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, block, asChild = false, loading = false, disabled, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, block }), className)}
        disabled={asChild ? undefined : disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        {asChild ? (
          children
        ) : (
          <>
            {loading && <Loader2 className="animate-spin" aria-hidden />}
            {children}
          </>
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
