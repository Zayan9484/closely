import { Award, FileText, Gauge, HeartPulse, LayoutDashboard, Mail, MessagesSquare, SquarePen, TrendingUp } from "lucide-react";

import { FloatCard, IconTile, MockWindow } from "@/components/marketing/mock";
import { ScoreBar, ScoreRing, SentimentTimeline } from "@/components/report/charts";
import { EvidenceQuote } from "@/components/report/evidence-quote";
import { InterestBadge } from "@/components/report/interest-badge";
import { healthCopy } from "@/components/report/health-copy";
import { SyntheticBadge } from "@/components/shared/synthetic-badge";
import { preprocessTranscript } from "@/lib/ai/preprocess";
import { getPreviewReport } from "@/lib/data/preview-reports";
import { dealHealth, speakerTimeline } from "@/lib/insights";
import { callScoreLabel } from "@/lib/scores";
import { cn } from "@/lib/utils";

const TABS = ["Overview", "Insights", "Qualification", "Coaching", "Follow-up", "Transcript"];

function Tile({ icon: Icon, label, value, suffix, children }: { icon: typeof Gauge; label: string; value: React.ReactNode; suffix?: string; children?: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-card border bg-card p-3.5 shadow-xs">
      <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
        <Icon className="size-3.5" aria-hidden="true" />
        <span className="truncate">{label}</span>
      </p>
      <p className="mt-1.5 flex items-baseline gap-1 text-metric-sm text-foreground tabular">
        {value}
        {suffix && <span className="text-caption font-medium text-muted-foreground">{suffix}</span>}
      </p>
      {children && <div className="mt-1.5">{children}</div>}
    </div>
  );
}

/**
 * Hero product visual: a report window built from the real report components
 * and the fictional "Cloud migration discovery call" sample, with three
 * floating cards for the headline outputs.
 */
export function HeroVisual() {
  const report = getPreviewReport("cloud-migration-discovery");
  if (!report) return null;
  const r = report.result;
  const signal = r.buying_signals[0];
  const quote = signal?.evidence[0];
  const health = dealHealth(r);
  const timeline = speakerTimeline(preprocessTranscript(report.transcript).turns, r.speakers);
  const customer = Math.round(r.metrics?.talk_share?.customer ?? 0);

  return (
    <div className="relative">
      <MockWindow title="Closely — Cloud migration discovery call" bodyClassName="flex bg-background">
        <aside className="hidden w-48 shrink-0 flex-col gap-0.5 border-r bg-card p-3 md:flex" aria-hidden="true">
          {[
            { icon: LayoutDashboard, label: "Dashboard" },
            { icon: SquarePen, label: "New analysis" },
            { icon: FileText, label: "Analyses", active: true },
          ].map((x) => (
            <span
              key={x.label}
              className={cn(
                "flex h-8 items-center gap-2 rounded-control px-2.5 text-label",
                x.active ? "bg-brand-subtle text-brand-text" : "text-muted-foreground"
              )}
            >
              <x.icon className="size-4" />
              {x.label}
            </span>
          ))}
          <div className="mt-auto rounded-control border bg-background p-2.5">
            <p className="text-caption text-muted-foreground">2 of 3 analyses</p>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
              <div className="h-full w-2/3 rounded-full bg-brand" />
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-card-title text-foreground">Cloud migration discovery call</p>
              <p className="mt-0.5 text-caption text-muted-foreground">Kestrel Freight · ~{r.metrics?.estimated_minutes ?? 3} min · 2 speakers</p>
            </div>
            <SyntheticBadge />
          </div>

          <div className="mt-4 flex gap-1 overflow-hidden border-b" aria-hidden="true">
            {TABS.map((t, i) => (
              <span
                key={t}
                className={cn(
                  "relative shrink-0 px-2.5 pb-2.5 text-caption",
                  i === 0 ? "text-foreground after:absolute after:inset-x-1.5 after:-bottom-px after:h-0.5 after:rounded-full after:bg-brand" : "text-muted-foreground"
                )}
              >
                {t}
              </span>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            <Tile icon={Gauge} label="Customer interest" value={r.interest.score} suffix="/100">
              <InterestBadge score={r.interest.score} />
            </Tile>
            {r.call_score && (
              <Tile icon={Award} label="Call score" value={r.call_score.score} suffix="/100">
                <span className="text-caption text-muted-foreground">{callScoreLabel(r.call_score.score)}</span>
              </Tile>
            )}
            {health && (
              <Tile icon={HeartPulse} label="Deal health" value={health.score} suffix="/100">
                <span className={cn("text-caption", healthCopy[health.band].className)}>{healthCopy[health.band].label}</span>
              </Tile>
            )}
            <Tile icon={MessagesSquare} label="Customer talk" value={customer} suffix="%">
              <ScoreBar value={customer} label="Customer talk share" className="bg-chart-customer" />
            </Tile>
          </div>

          {r.sentiment && (
            <div className="mt-2.5 rounded-card border bg-card p-4 shadow-xs">
              <p className="text-label text-foreground">Customer sentiment through the call</p>
              <div className="mt-3">
                <SentimentTimeline segments={r.sentiment.segments} timeline={timeline} moments={r.key_moments} />
              </div>
            </div>
          )}
        </div>
      </MockWindow>

      {signal && quote && (
        <FloatCard className="absolute -bottom-10 -left-10 hidden w-80 animate-float xl:block">
          <div className="flex items-center gap-2.5">
            <IconTile icon={TrendingUp} tone="success" size="sm" />
            <p className="text-label text-foreground">Buying signal</p>
            <span className="ml-auto text-caption text-success">Stated</span>
          </div>
          <p className="mt-2.5 text-subheading text-foreground">{signal.title}</p>
          <EvidenceQuote className="mt-2.5" speaker="Customer" turnId={quote.turn_id} quote={quote.quote} />
        </FloatCard>
      )}

      {health && (
        <FloatCard className="absolute top-28 -right-12 hidden w-60 animate-float-delayed xl:block">
          <div className="flex items-center gap-3.5">
            <div className="relative">
              <ScoreRing value={health.score} size={56} />
              <span className="absolute inset-0 flex items-center justify-center font-display text-subheading font-bold text-foreground tabular">
                {health.score}
              </span>
            </div>
            <div className="min-w-0">
              <p className="text-label text-foreground">Deal health</p>
              <p className={cn("text-caption", healthCopy[health.band].className)}>{healthCopy[health.band].label}</p>
              <p className="mt-0.5 text-caption text-muted-foreground">{health.factors.find((f) => f.key === "qualification")?.detail}</p>
            </div>
          </div>
        </FloatCard>
      )}

      <FloatCard className="absolute -right-8 -bottom-8 hidden w-72 animate-float xl:block">
        <div className="flex items-center gap-2.5">
          <IconTile icon={Mail} tone="indigo" size="sm" />
          <p className="text-label text-foreground">Follow-up email drafted</p>
        </div>
        <p className="mt-2.5 truncate text-meta text-foreground">{r.follow_up_email.subject}</p>
        <div className="mt-2 space-y-1.5" aria-hidden="true">
          <div className="h-1.5 w-full rounded-full bg-muted" />
          <div className="h-1.5 w-5/6 rounded-full bg-muted" />
          <div className="h-1.5 w-2/3 rounded-full bg-muted" />
        </div>
      </FloatCard>
    </div>
  );
}
