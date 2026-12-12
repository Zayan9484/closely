import { cn } from "@/lib/utils";

type EvidenceQuoteProps = {
  /** "Customer", "Rep", or a speaker's name. */
  speaker: string;
  /** Transcript turn reference, e.g. "T14". */
  turnId?: string;
  quote: string;
  /** Makes the quote a button, e.g. to jump to the turn in the transcript. */
  onSelect?: () => void;
  className?: string;
};

/**
 * Closely's signature element: a verbatim transcript excerpt.
 * Muted block, 2px brand rule on the left, speaker + mono turn ID on top.
 * Stack several with 8px gaps.
 */
export function EvidenceQuote({ speaker, turnId, quote, onSelect, className }: EvidenceQuoteProps) {
  const body = (
    <>
      <span className="flex items-center gap-2">
        <span className="text-caption text-foreground">{speaker}</span>
        {turnId && <span className="text-mono-meta text-muted-foreground">{turnId}</span>}
      </span>
      <q className="mt-1 block text-body text-foreground before:content-['“'] after:content-['”']">{quote}</q>
    </>
  );

  const classes = cn("block w-full rounded-r-control border-l-2 border-brand bg-muted px-3.5 py-2.5 text-left", className);

  if (onSelect) {
    return (
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          classes,
          "transition-colors duration-150 ease-out hover:bg-accent focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring"
        )}
        title={turnId ? `Show ${turnId} in the transcript` : undefined}
      >
        {body}
      </button>
    );
  }
  return <figure className={classes}>{body}</figure>;
}
