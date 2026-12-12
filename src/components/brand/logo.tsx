import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * CallProof mark: a speech bubble whose interior reads as a waveform
 * resolving into a check — a conversation, verified.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("size-7 shrink-0", className)}
    >
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <path
        d="M9.5 8.5h13a3 3 0 0 1 3 3v7.5a3 3 0 0 1-3 3h-7l-4.25 3.25V22h-1.75a3 3 0 0 1-3-3v-7.5a3 3 0 0 1 3-3Z"
        className="fill-primary-foreground/12 stroke-primary-foreground/30"
        strokeWidth="1"
      />
      <path
        d="M10.5 15.25v1.5M13.25 13.5v5"
        className="stroke-primary-foreground/70"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M16.25 16.4l2.1 2.1 4.4-4.75"
        className="stroke-brand"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export function Logo({
  className,
  href = "/",
  showWordmark = true,
}: {
  className?: string;
  href?: string;
  showWordmark?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-2 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
        className
      )}
      aria-label="CallProof home"
    >
      <LogoMark />
      {showWordmark && (
        <span className="text-[0.95rem] font-semibold tracking-tight text-foreground">
          CallProof
        </span>
      )}
    </Link>
  );
}
