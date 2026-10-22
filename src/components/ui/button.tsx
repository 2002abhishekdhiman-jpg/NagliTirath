import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost" | "dark" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 font-medium tracking-wide transition-all duration-300 ease-[var(--ease-heritage)] rounded-full disabled:pointer-events-none disabled:opacity-55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron";

const variants: Record<Variant, string> = {
  primary:
    "bg-saffron text-white shadow-[0_10px_30px_-12px_rgba(168,62,32,0.7)] hover:bg-terracotta hover:-translate-y-0.5 active:translate-y-0",
  secondary:
    "border border-gold/60 bg-transparent text-brown hover:bg-cream hover:border-gold",
  ghost: "text-brown hover:bg-cream/70",
  dark: "bg-brown text-ivory hover:bg-brown-700 hover:-translate-y-0.5",
  danger: "bg-terracotta text-white hover:bg-saffron",
};

const sizes: Record<Size, string> = {
  sm: "text-xs px-4 py-2",
  md: "text-sm px-6 py-3",
  lg: "text-[0.95rem] px-8 py-3.5",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

type ButtonProps = Omit<React.ComponentProps<"button">, "className"> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  className?: string;
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonClass(variant, size, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && (
        <span
          aria-hidden
          className="size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}
