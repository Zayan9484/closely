import Link from "next/link";

import { cn } from "@/lib/utils";

/**
 * The Closely mark. Geometry is final (traced from the owner's logo):
 * viewBox 0 0 24 30, three filled polygons. Do not redraw or re-proportion.
 * Inherits currentColor; always rendered at the 4:5 aspect ratio.
 */
export function LogoMark({ height = 18, className }: { height?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 30"
      width={(height * 24) / 30}
      height={height}
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={cn("shrink-0", className)}
    >
      <path d="M8 5H16L8 15L16 25H8L0 15Z" />
      <path d="M12 0H20L24 5L20 10Z" />
      <path d="M20 20L24 25L20 30H12Z" />
    </svg>
  );
}

/**
 * Lockup sizes. Rule: mark height ≈ 1.15 × font size, gap ≈ 0.5 × font size.
 * Values are px; the font sizes are brand-specific and live only here.
 */
const SIZES = {
  sm: { text: 16, mark: 18, gap: 8 },
  md: { text: 18, mark: 21, gap: 9 },
  lg: { text: 19, mark: 22, gap: 10 },
} as const;

export type LogoSize = keyof typeof SIZES;

export function Logo({
  size = "sm",
  href = "/",
  markOnly = false,
  className,
}: {
  size?: LogoSize;
  href?: string;
  markOnly?: boolean;
  className?: string;
}) {
  const s = SIZES[size];
  return (
    <Link
      href={href}
      aria-label="Closely home"
      className={cn(
        "inline-flex items-center rounded-badge text-foreground outline-hidden focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
      style={{ gap: s.gap }}
    >
      <LogoMark height={s.mark} />
      {!markOnly && (
        <span className="wordmark" style={{ fontSize: s.text }}>
          Closely
        </span>
      )}
    </Link>
  );
}
