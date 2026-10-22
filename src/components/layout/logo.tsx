import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Nangli Tirath identity mark.
 *
 * Abstract temple-arch + diya (lamp) geometry — decorative SVG, explicitly not
 * a historical asset. Replace with the official trust logo when authorized
 * (Site Settings → Logo).
 */
export function LogoMark({ className, tone = "saffron" }: { className?: string; tone?: "saffron" | "ivory" }) {
  const stroke = tone === "saffron" ? "#C95B2B" : "#F7F2EC";
  const accent = tone === "saffron" ? "#B68A45" : "#B68A45";
  return (
    <svg
      viewBox="0 0 40 40"
      className={cn("size-9", className)}
      role="img"
      aria-label="Nangli Tirath emblem"
      fill="none"
    >
      <path
        d="M20 3c7.5 0 13.5 6 13.5 13.5V37h-27V16.5C6.5 9 12.5 3 20 3Z"
        stroke={stroke}
        strokeWidth="2.2"
      />
      <path d="M14 37V22.5a6 6 0 0 1 12 0V37" stroke={accent} strokeWidth="1.6" />
      <path
        d="M20 12.2c1.9 1.7 2.9 3.3 2.9 5a2.9 2.9 0 1 1-5.8 0c0-1.7 1-3.3 2.9-5Z"
        fill={accent}
      />
    </svg>
  );
}

export function Logo({
  href = "/",
  tone = "saffron",
  className,
  onClick,
}: {
  href?: string;
  tone?: "saffron" | "ivory";
  className?: string;
  onClick?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label="Nangli Tirath — home"
    >
      <LogoMark tone={tone} />
      <span className="leading-none">
        <span
          className={cn(
            "block font-display text-lg font-semibold tracking-tight",
            tone === "saffron" ? "text-brown" : "text-ivory"
          )}
        >
          Nangli Tirath
        </span>
        <span
          className={cn(
            "mt-0.5 block text-[0.62rem] font-medium tracking-[0.28em] uppercase",
            tone === "saffron" ? "text-taupe" : "text-gold"
          )}
        >
          Nangli Dham
        </span>
      </span>
    </Link>
  );
}
