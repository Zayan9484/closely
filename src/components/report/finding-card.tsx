import { EvidenceQuote } from "@/components/report/evidence-quote";
import { FindingBasis, type Basis } from "@/components/report/finding-basis";
import { cn } from "@/lib/utils";

export type FindingEvidence = { turnId: string; speaker: string; quote: string; verified?: boolean };

/** One finding: header badges, title, explanation, evidence quotes, optional extra (e.g. a recommendation). */
export function FindingCard({
  title,
  basis,
  explanation,
  evidence,
  badges,
  meta,
  children,
  onSelectEvidence,
  className,
}: {
  title: string;
  basis: Basis;
  explanation?: string;
  evidence: FindingEvidence[];
  /** Extra badges shown before the basis badge (category, status, strength…). */
  badges?: React.ReactNode;
  /** Small text at the right of the header (e.g. confidence). */
  meta?: React.ReactNode;
  children?: React.ReactNode;
  onSelectEvidence?: (turnId: string) => void;
  className?: string;
}) {
  return (
    <article className={cn("rounded-card border bg-card p-5 sm:p-6", className)}>
      <div className="flex flex-wrap items-center gap-2">
        {badges}
        <FindingBasis basis={basis} />
        {meta && <span className="ml-auto text-meta text-muted-foreground">{meta}</span>}
      </div>
      <h3 className="mt-3 text-subheading text-foreground">{title}</h3>
      {explanation && <p className="prose-measure mt-1 text-body text-pretty text-muted-foreground">{explanation}</p>}
      {evidence.length > 0 && (
        <div className="mt-4 space-y-3">
          {evidence.map((e, i) => (
            <EvidenceQuote
              key={`${e.turnId}-${i}`}
              speaker={e.speaker}
              turnId={e.turnId}
              quote={e.quote}
              verified={e.verified}
              onSelect={onSelectEvidence ? () => onSelectEvidence(e.turnId) : undefined}
            />
          ))}
        </div>
      )}
      {children}
    </article>
  );
}
