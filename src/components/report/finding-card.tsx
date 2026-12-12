import { EvidenceQuote } from "@/components/report/evidence-quote";
import { FindingBasis, type Basis } from "@/components/report/finding-basis";
import { cn } from "@/lib/utils";

export type FindingEvidence = { turnId: string; speaker: string; quote: string };

/**
 * One finding, laid out as text (not a card): title, a single meta line
 * (basis · optional tag · confidence), explanation, then evidence quotes.
 * Wrap it in a card only where the finding stands alone (e.g. the landing page).
 */
export function FindingCard({
  title,
  basis,
  explanation,
  evidence,
  tag,
  meta,
  children,
  onSelectEvidence,
  className,
}: {
  title: string;
  basis: Basis;
  explanation?: string;
  evidence: FindingEvidence[];
  /** One extra marker for the meta line, e.g. strength or status as dot + text. */
  tag?: React.ReactNode;
  /** Trailing meta text, e.g. "High confidence". */
  meta?: React.ReactNode;
  children?: React.ReactNode;
  onSelectEvidence?: (turnId: string) => void;
  className?: string;
}) {
  return (
    <article className={cn("min-w-0", className)}>
      <h3 className="text-subheading text-foreground">{title}</h3>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-meta text-muted-foreground">
        <FindingBasis basis={basis} />
        {tag}
        {meta && <span>{meta}</span>}
      </div>
      {explanation && <p className="prose-measure mt-2 text-prose text-muted-foreground">{explanation}</p>}
      {evidence.length > 0 && (
        <div className="mt-3 space-y-2">
          {evidence.map((e, i) => (
            <EvidenceQuote
              key={`${e.turnId}-${i}`}
              speaker={e.speaker}
              turnId={e.turnId}
              quote={e.quote}
              onSelect={onSelectEvidence ? () => onSelectEvidence(e.turnId) : undefined}
            />
          ))}
        </div>
      )}
      {children}
    </article>
  );
}
