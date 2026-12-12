import { Award, Gauge, MessagesSquare, TrendingUp } from "lucide-react";

import { ScoreBar, SentimentTimeline } from "@/components/report/charts";
import { FindingCard } from "@/components/report/finding-card";
import { InterestBadge } from "@/components/report/interest-badge";
import { callScoreLabel } from "@/lib/scores";
import { FindingChip } from "@/components/shared/finding-chip";
import { SyntheticBadge } from "@/components/shared/synthetic-badge";
import { preprocessTranscript } from "@/lib/ai/preprocess";
import { getPreviewReport } from "@/lib/data/preview-reports";
import { speakerTimeline } from "@/lib/insights";

function Stat({ icon: Icon, label, value, suffix, children }: { icon: typeof Gauge; label: string; value: React.ReactNode; suffix?: string; children?: React.ReactNode }) {
  return (
    <div className="min-w-0 p-4">
      <p className="flex items-center gap-1.5 text-meta text-muted-foreground">
        <Icon className="size-3.5" aria-hidden="true" />
        {label}
      </p>
      <p className="mt-1.5 flex items-baseline gap-1 text-title text-foreground">
        {value}
        {suffix && <span className="text-meta text-muted-foreground">{suffix}</span>}
      </p>
      {children && <div className="mt-1">{children}</div>}
    </div>
  );
}

/**
 * Landing-page product visual, built from the real report components and the
 * fictional "Cloud migration discovery call" sample report (preview data).
 */
export function ProductPreview() {
  const report = getPreviewReport("cloud-migration-discovery");
  if (!report) return null;
  const r = report.result;
  const signal = r.buying_signals[0];
  const timeline = speakerTimeline(preprocessTranscript(report.transcript).turns, r.speakers);

  return (
    <div className="overflow-hidden rounded-card border bg-card text-left shadow-dialog">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <div className="min-w-0">
          <p className="text-subheading text-foreground">Cloud migration discovery call</p>
          <p className="mt-0.5 text-meta text-muted-foreground">Kestrel Freight · ~{r.metrics?.estimated_minutes ?? 3} min · 2 speakers</p>
        </div>
        <SyntheticBadge />
      </div>

      <div className="grid grid-cols-2 divide-x divide-y border-b sm:grid-cols-4 sm:divide-y-0">
        <Stat icon={Gauge} label="Customer interest" value={r.interest.score} suffix="/100">
          <InterestBadge score={r.interest.score} />
        </Stat>
        {r.call_score && (
          <Stat icon={Award} label="Call score" value={r.call_score.score} suffix="/100">
            <span className="text-meta text-muted-foreground">{callScoreLabel(r.call_score.score)}</span>
          </Stat>
        )}
        {r.sentiment && (
          <Stat icon={TrendingUp} label="Call outcome" value={r.sentiment.outcome === "positive" ? "Positive" : r.sentiment.outcome === "negative" ? "Negative" : "Neutral"} />
        )}
        {r.metrics?.talk_share && (
          <Stat icon={MessagesSquare} label="Customer talk" value={Math.round(r.metrics.talk_share.customer)} suffix="%">
            <ScoreBar value={r.metrics.talk_share.customer} label="Customer talk share" className="bg-chart-customer" />
          </Stat>
        )}
      </div>

      <div className="grid md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] md:divide-x">
        {r.sentiment && (
          <div className="min-w-0 p-5">
            <p className="text-label text-foreground">Customer sentiment through the call</p>
            <div className="mt-4">
              <SentimentTimeline segments={r.sentiment.segments} timeline={timeline} moments={r.key_moments} />
            </div>
          </div>
        )}
        {signal && (
          <FindingCard
            className="border-t p-5 md:border-t-0"
            tag={<FindingChip category="buying-signal" label="Buying signal" />}
            basis={signal.basis}
            title={signal.title}
            evidence={signal.evidence.slice(0, 1).map((e) => ({ turnId: e.turn_id, speaker: "Customer", quote: e.quote }))}
          />
        )}
      </div>
    </div>
  );
}
