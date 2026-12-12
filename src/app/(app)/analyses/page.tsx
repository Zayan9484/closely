import type { Metadata } from "next";
import Link from "next/link";
import { FileSearch, Plus } from "lucide-react";

import { EmptyState } from "@/components/app/empty-state";
import { PageHeader } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = { title: "Analyses" };

export default function AnalysesPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Analyses"
        description="Every conversation you've analysed, newest first."
        actions={
          <Button asChild size="lg">
            <Link href="/analyses/new">
              <Plus data-icon="inline-start" />
              New analysis
            </Link>
          </Button>
        }
      />

      <div className="overflow-hidden rounded-xl border bg-card shadow-soft">
        <div className="hidden grid-cols-[1fr_9rem_8rem_7rem] gap-4 border-b bg-surface/60 px-5 py-2.5 md:grid">
          {["Conversation", "Interest", "Signals", "Date"].map((h) => (
            <span key={h} className="eyebrow">
              {h}
            </span>
          ))}
        </div>
        <EmptyState
          icon={FileSearch}
          title="Your analysis history is empty"
          description="Reports you create will be listed here, so you can come back to the evidence, next steps and follow-up email at any time."
          className="py-20"
        >
          <Button asChild size="lg">
            <Link href="/analyses/new">Analyse your first conversation</Link>
          </Button>
        </EmptyState>
      </div>
    </div>
  );
}
