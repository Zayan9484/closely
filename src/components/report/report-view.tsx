"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Award, Compass, FileText, LayoutDashboard, Lightbulb, MessageSquareText, Send, ShieldCheck, TriangleAlert } from "lucide-react";

import {
  CoachingPanel,
  FollowUpPanel,
  InsightsPanel,
  OverviewPanel,
  QualificationPanel,
  TranscriptPanel,
  type ReportData,
} from "@/components/report/report-panels";
import { AskPanel, DiscoveryPanel } from "@/components/report/report-extra";
import { ReportNavContext } from "@/components/report/report-ui";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { AnalysisResult } from "@/lib/ai/schema";
import type { Turn } from "@/lib/ai/preprocess";
import { cn } from "@/lib/utils";
import { conversationStats, dealHealth, speakerTimeline, topicShares } from "@/lib/insights";

type Props = {
  analysisId: string;
  isSample: boolean;
  result: AnalysisResult;
  turns: Turn[];
};

const TABS = ["overview", "insights", "qualification", "discovery", "coaching", "follow-up", "ask", "transcript"] as const;
type TabId = (typeof TABS)[number];
const isTab = (v: string): v is TabId => (TABS as readonly string[]).includes(v);

/** Each tab's colour: its tab-bar marker and every card inside it use this tone. */
const TAB_TONE: Record<TabId, string> = {
  overview: "tone-brand",
  insights: "tone-amber",
  qualification: "tone-indigo",
  discovery: "tone-sky",
  coaching: "tone-violet",
  "follow-up": "tone-success",
  ask: "tone-brand",
  transcript: "tone-neutral",
};

/**
 * The report: six tabs (overview, deal insights, qualification & risks,
 * coaching, follow-up, transcript). The active tab is mirrored in the URL
 * hash so it survives a reload and can be shared. Any evidence quote opens
 * the transcript at its turn.
 */
export function ReportView({ analysisId, isSample, result, turns }: Props) {
  const [tab, setTab] = useState<TabId>("overview");
  const [highlighted, setHighlighted] = useState<string | null>(null);
  const turnRefs = useRef(new Map<string, HTMLLIElement>());
  const pendingScroll = useRef<string | null>(null);
  const tabsRef = useRef<HTMLDivElement>(null);

  // Restore the tab from the URL hash after hydration.
  useEffect(() => {
    const fromHash = () => {
      const h = window.location.hash.slice(1);
      if (isTab(h)) setTab(h);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, []);

  const openTab = useCallback((next: string) => {
    if (!isTab(next)) return;
    setTab(next);
    window.history.replaceState(null, "", next === "overview" ? window.location.pathname + window.location.search : `#${next}`);
    tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const scrollToTurn = useCallback((turnId: string) => {
    const el = turnRefs.current.get(turnId);
    if (!el) return false;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    el.focus({ preventScroll: true });
    return true;
  }, []);

  const showTurn = useCallback(
    (turnId: string) => {
      setHighlighted(turnId);
      if (tab === "transcript" && scrollToTurn(turnId)) return;
      pendingScroll.current = turnId;
      setTab("transcript");
      window.history.replaceState(null, "", "#transcript");
    },
    [tab, scrollToTurn]
  );

  // After switching to the transcript, scroll to the requested turn.
  useEffect(() => {
    if (tab === "transcript" && pendingScroll.current) {
      const id = pendingScroll.current;
      pendingScroll.current = null;
      requestAnimationFrame(() => scrollToTurn(id));
    }
  }, [tab, scrollToTurn]);

  const registerTurn = useCallback((id: string, el: HTMLLIElement | null) => {
    if (el) turnRefs.current.set(id, el);
    else turnRefs.current.delete(id);
  }, []);

  const nav = useMemo(() => ({ showTurn, openTab }), [showTurn, openTab]);
  const data: ReportData = useMemo(
    () => ({
      result,
      turns,
      timeline: speakerTimeline(turns, result.speakers),
      stats: conversationStats(turns, result.speakers),
      health: dealHealth(result),
      topics: result.sentiment ? topicShares(result.sentiment.segments, turns) : [],
    }),
    [result, turns]
  );
  const quality = result.data_quality;
  const { meta } = result;
  const agents = meta.agents;
  const insightsCount =
    result.buying_signals.length +
    result.objections.length +
    result.customer_needs.length +
    result.pain_points.length +
    result.competitor_mentions.length +
    (result.customer_questions?.length ?? 0);
  const riskCount = result.risks?.length;

  const tabList: { id: TabId; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "insights", label: "Deal insights", icon: Lightbulb, count: insightsCount },
    { id: "qualification", label: "Qualification & risks", icon: ShieldCheck, count: riskCount },
    { id: "discovery", label: "Discovery", icon: Compass },
    { id: "coaching", label: "Coaching", icon: Award },
    { id: "follow-up", label: "Follow-up", icon: Send },
    { id: "ask", label: "Ask", icon: MessageSquareText },
    { id: "transcript", label: "Transcript", icon: FileText },
  ];

  return (
    <ReportNavContext.Provider value={nav}>
      <div className="space-y-6">
        {(quality.transcript_quality !== "good" || !quality.speaker_labels_detected) && (
          <Alert variant={quality.transcript_quality === "poor" ? "warning" : "default"}>
            <TriangleAlert aria-hidden="true" />
            <AlertTitle>
              {quality.transcript_quality === "poor"
                ? "This transcript couldn't be analyzed reliably"
                : quality.transcript_quality === "partial"
                  ? "This transcript looks incomplete"
                  : "No speaker labels detected"}
            </AlertTitle>
            <AlertDescription>
              {quality.notes && <p>{quality.notes}</p>}
              {!quality.speaker_labels_detected && (
                <p>Without labels like &ldquo;Customer:&rdquo; and &ldquo;Rep:&rdquo;, findings and talk metrics are less accurate.</p>
              )}
            </AlertDescription>
          </Alert>
        )}

        <Tabs value={tab} onValueChange={(v) => openTab(v)} className="gap-6">
          <div ref={tabsRef} className="sticky top-14 z-20 -mx-5 scroll-mt-14 bg-background/90 px-5 backdrop-blur-xl lg:top-16 lg:-mx-10 lg:scroll-mt-16 lg:px-10">
            <TabsList aria-label="Report sections">
              {tabList.map((t) => (
                <TabsTrigger key={t.id} value={t.id} className={cn(TAB_TONE[t.id], "[&_svg]:text-[var(--tone-text)]")}>
                  <t.icon aria-hidden="true" />
                  {t.label}
                  {t.count !== undefined && <span className="text-meta text-muted-foreground tabular">{t.count}</span>}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <TabsContent value="overview" className={TAB_TONE["overview"]}>
            <OverviewPanel data={data} />
          </TabsContent>
          <TabsContent value="insights" className={TAB_TONE["insights"]}>
            <InsightsPanel result={result} />
          </TabsContent>
          <TabsContent value="qualification" className={TAB_TONE["qualification"]}>
            <QualificationPanel data={data} failed={agents?.dynamics === "failed"} />
          </TabsContent>
          <TabsContent value="discovery" className={TAB_TONE["discovery"]}>
            <DiscoveryPanel result={result} failed={agents?.domain === "failed"} />
          </TabsContent>
          <TabsContent value="coaching" className={TAB_TONE["coaching"]}>
            <CoachingPanel data={data} failed={agents?.coach === "failed"} />
          </TabsContent>
          <TabsContent value="follow-up" className={TAB_TONE["follow-up"]}>
            <FollowUpPanel data={data} />
          </TabsContent>
          {/* Kept mounted so the chat survives switching tabs. */}
          <TabsContent value="ask" forceMount className={cn(TAB_TONE.ask, "data-[state=inactive]:hidden")}>
            <AskPanel analysisId={analysisId} result={result} isSample={isSample} />
          </TabsContent>
          <TabsContent value="transcript" forceMount className={cn(TAB_TONE.transcript, "data-[state=inactive]:hidden")}>
            <TranscriptPanel result={result} turns={turns} highlighted={highlighted} registerTurn={registerTurn} />
          </TabsContent>
        </Tabs>

        <footer className="flex flex-col gap-1 border-t pt-5 text-meta text-muted-foreground sm:flex-row sm:justify-between sm:gap-6">
          <p>AI-generated. Quotes are checked against your transcript; &lsquo;Inferred&rsquo; findings are interpretations. Talk metrics are computed from the transcript.</p>
          <p className="shrink-0 tabular">
            {meta.quotes_verified} of {meta.quotes_total} quotes verified
            {meta.findings_downgraded > 0 && ` · ${meta.findings_downgraded} downgraded to Inferred`}
          </p>
        </footer>
      </div>
    </ReportNavContext.Provider>
  );
}
