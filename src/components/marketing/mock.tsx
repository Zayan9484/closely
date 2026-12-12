import { cn } from "@/lib/utils";

/**
 * Product-visual building blocks for the landing page. Everything shown in
 * them comes from the fictional sample reports and is labelled as such.
 */

/** An app window: title bar with window controls, then the content. */
export function MockWindow({
  title,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-panel border bg-card text-left shadow-float ring-1 ring-foreground/[0.03]", className)}>
      <div className="flex h-10 items-center gap-3 border-b bg-muted/60 px-4">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="size-2.5 rounded-full bg-border-strong" />
          <span className="size-2.5 rounded-full bg-border-strong" />
          <span className="size-2.5 rounded-full bg-border-strong" />
        </span>
        {title && <span className="min-w-0 flex-1 truncate text-center text-caption text-muted-foreground">{title}</span>}
        <span className="w-[42px]" aria-hidden="true" />
      </div>
      <div className={bodyClassName}>{children}</div>
    </div>
  );
}

/** A small card that floats over a product visual. */
export function FloatCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-card border bg-card p-4 text-left shadow-float", className)}>{children}</div>;
}

/** Icon in a tinted rounded square. */
export function IconTile({
  icon: Icon,
  tone = "brand",
  size = "md",
  className,
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone?: "brand" | "indigo" | "violet" | "sky" | "success" | "warning" | "danger" | "neutral";
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const tones = {
    brand: "bg-brand-subtle text-brand-text ring-brand-muted",
    indigo: "bg-indigo-subtle text-indigo ring-indigo/15",
    violet: "bg-violet-subtle text-violet ring-violet/15",
    sky: "bg-sky-subtle text-sky ring-sky/15",
    success: "bg-success-subtle text-success ring-success/15",
    warning: "bg-warning-subtle text-warning ring-warning/15",
    danger: "bg-destructive-subtle text-destructive-text ring-destructive/15",
    neutral: "bg-muted text-foreground ring-border",
  } as const;
  const sizes = { sm: "size-7 [&>svg]:size-3.5", md: "size-10 [&>svg]:size-5", lg: "size-12 [&>svg]:size-6" } as const;
  return (
    <span className={cn("flex shrink-0 items-center justify-center rounded-control ring-1 ring-inset", tones[tone], sizes[size], className)} aria-hidden="true">
      <Icon />
    </span>
  );
}
