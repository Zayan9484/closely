import Link from "next/link";
import { Suspense } from "react";

import { TestModeBadge } from "@/components/billing/test-mode-badge";
import { SectionHeading } from "@/components/marketing/section-heading";
import { PlanCards } from "@/components/shared/plan-cards";
import { Button } from "@/components/ui/button";
import { getAuthUser } from "@/lib/auth";
import { PAID_PLAN_IDS } from "@/lib/billing/config";
import { isBillingConfigured, isBillingSandbox } from "@/lib/billing/server";
import { getPlan, type PlanId } from "@/lib/plans";

/** Paid-plan buttons that go to sign-up (signed out) or to /billing (signed in). */
function paidPlanLinks(href: string): Partial<Record<PlanId, React.ReactNode>> {
  return Object.fromEntries(
    PAID_PLAN_IDS.map((id) => [
      id,
      <Button key={id} asChild size="lg" variant={getPlan(id).highlighted ? "default" : "secondary"} className="w-full">
        <Link href={href}>Choose {getPlan(id).name}</Link>
      </Button>,
    ])
  );
}

async function PlanCardsForVisitor() {
  const user = await getAuthUser();
  return <PlanCards className="mt-16" actions={paidPlanLinks(user ? "/billing" : "/signup")} />;
}

export function Pricing() {
  const configured = isBillingConfigured();
  return (
    <section id="pricing" className="scroll-mt-20 border-t bg-card py-24 md:py-32">
      <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
        <SectionHeading
          eyebrow="Pricing"
          title="Simple plans that grow with your pipeline"
          description={
            configured
              ? "Start free with three analyses a month. Upgrade when your pipeline grows."
              : "Start free with three analyses a month. Paid plans are coming soon."
          }
        />
        {configured && isBillingSandbox() && (
          <div className="mt-6 flex justify-center">
            <TestModeBadge />
          </div>
        )}
        {configured ? (
          // Signed-in state is request-time data: the static shell links to sign-up.
          <Suspense fallback={<PlanCards className="mt-16" actions={paidPlanLinks("/signup")} />}>
            <PlanCardsForVisitor />
          </Suspense>
        ) : (
          <PlanCards className="mt-16" />
        )}
        <p className="mt-8 text-center text-meta text-muted-foreground">
          Prices in USD. One analysis is one conversation transcript.
        </p>
      </div>
    </section>
  );
}
