import { CircleCheck } from "lucide-react";

import { cn } from "@/lib/utils";

type EvidenceQuoteProps = {
  /** "Customer", "Rep", or a speaker's name. */
  speaker: string;
  /** Transcript turn reference, e.g. "T14". */
  turnId?: string;
  quote: string;
  /** Show the "Verified in transcript" note (quote matched against the transcript). */
  verified?: boolean;
  /** Makes the quote a button, e.g. to jump to the turn in the transcript. */
  onSelect?: () => void;
  className?: string;
};

/**
 * Closely's signature element: a verbatim transcript excerpt with a brand
 * rule on the left. Used wherever a finding cites the conversation.
 */
export function EvidenceQuote({
  speaker,
  turnId,
  quote,
  verified = false,
  onSelect,
  className,
}: EvidenceQuoteProps) {
  const body = (
    <>
      <span className="flex items-center gap-2">
        <span className="text-caption font-semibold text-foreground">{speaker}</span>
        {turnId && <span className="font-mono text-caption font-normal text-muted-foreground">{turnId}</span>}
      </span>
      <q className="mt-1.5 block text-body text-foreground before:content-['“'] after:content-['”']">{quote}</q>
      {verified && (
        <span className="mt-2 flex items-center gap-1 text-caption font-normal text-muted-foreground">
          <CircleCheck className="size-3.5" aria-hidden="true" />
          Verified in transcript
        </span>
      )}
    </>
  );

  const classes = cn(
    "block w-full rounded-r-control border-l-2 border-primary bg-muted px-4 py-3 text-left",
    className
  );

  if (onSelect) {
    return (
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          classes,
          "transition-colors duration-150 hover:bg-brand-subtle focus-visible:ring-2 focus-visible:ring-ring/30 focus-visible:outline-none"
        )}
      >
        {body}
      </button>
    );
  }
  return <figure className={classes}>{body}</figure>;
}
