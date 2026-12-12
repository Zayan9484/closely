import Link from "next/link";
import { Quote } from "lucide-react";

import { cn } from "@/lib/utils";

/** 20px brand-teal square with a quote glyph. Swap this to change the mark everywhere. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground",
        className
      )}
    >
      <Quote className="size-3 fill-current" strokeWidth={0} />
    </span>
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
        "inline-flex items-center gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className
      )}
      aria-label="CallProof home"
    >
      <LogoMark />
      {showWordmark && (
        <span className="text-[1.0625rem] leading-none font-bold tracking-[-0.02em] text-foreground">
          CallProof
        </span>
      )}
    </Link>
  );
}
