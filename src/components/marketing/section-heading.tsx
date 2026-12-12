import { cn } from "@/lib/utils";

/** Mono eyebrow label with a small brand dot. */
export function Eyebrow({ children, inverse = false, className }: { children: React.ReactNode; inverse?: boolean; className?: string }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-2 text-eyebrow",
        inverse ? "text-brand-text" : "text-brand-text",
        className
      )}
    >
      <span className="size-1.5 rounded-full bg-brand" aria-hidden="true" />
      {children}
    </p>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  inverse = false,
  className,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "center" | "left";
  /** For dark (ink) bands. */
  inverse?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      <Eyebrow inverse={inverse}>{eyebrow}</Eyebrow>
      <h2 className={cn("mt-4 text-headline", inverse ? "text-ink-foreground" : "text-foreground")}>{title}</h2>
      {description && (
        <p className={cn("mt-4 max-w-[58ch] text-lead", inverse ? "text-ink-muted" : "text-muted-foreground", align === "center" && "mx-auto")}>
          {description}
        </p>
      )}
    </div>
  );
}
