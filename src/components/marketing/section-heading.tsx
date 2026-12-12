import { cn } from "@/lib/utils";

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  className,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description?: React.ReactNode;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div className={cn("max-w-2xl", align === "center" && "mx-auto text-center", className)}>
      <p className="text-label text-muted-foreground">{eyebrow}</p>
      <h2 className="mt-2 text-landing-h2-sm text-foreground md:text-landing-h2">{title}</h2>
      {description && (
        <p className={cn("mt-3 text-body-lg text-pretty text-muted-foreground", align === "center" && "mx-auto")}>
          {description}
        </p>
      )}
    </div>
  );
}
