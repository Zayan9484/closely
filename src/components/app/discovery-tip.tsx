"use client";

import { useState, useSyncExternalStore } from "react";
import { Lightbulb, RefreshCw } from "lucide-react";

import { DOMAIN_IDS, domainPlaybooks } from "@/config/domains";

/** Every discovery topic from the domain playbooks, interleaved across fields. */
const TIPS = (() => {
  const lists = DOMAIN_IDS.map((id) => domainPlaybooks[id].topics.map((t) => ({ field: domainPlaybooks[id].label, icon: domainPlaybooks[id].icon, ...t })));
  const longest = Math.max(...lists.map((l) => l.length));
  const out: (typeof lists)[number] = [];
  for (let i = 0; i < longest; i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
})();

const noopSubscribe = () => () => {};
const dayOfYear = () => {
  const d = new Date();
  return Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86_400_000);
};

/**
 * Tip of the day: one discovery topic from the playbooks the analysis scores
 * against, rotating daily, with a button for another.
 *
 * It's the optional part of the sidebar, so on short desktop windows it gives
 * way first: no description at 800px tall or less, hidden at 760px or less,
 * so navigation and "Next up" fit without scrolling.
 */
export function DiscoveryTip() {
  // The day is only known in the browser; the server renders the first tip.
  const day = useSyncExternalStore(noopSubscribe, dayOfYear, () => 0);
  const [offset, setOffset] = useState(0);
  const tip = TIPS[(day + offset) % TIPS.length];

  return (
    <section aria-labelledby="tip-title" className="relative overflow-hidden rounded-card bg-ink p-3.5 text-ink-foreground lg:[@media(max-height:760px)]:hidden">
      <div className="pointer-events-none absolute -top-8 -right-8 size-28 rounded-full bg-indigo/40 blur-2xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -bottom-10 -left-6 size-24 rounded-full bg-brand/30 blur-2xl" aria-hidden="true" />
      <div className="relative flex items-center gap-2">
        <Lightbulb className="size-4 shrink-0 text-warning" aria-hidden="true" />
        <h2 id="tip-title" className="min-w-0 truncate text-label">
          Tip <span className="text-ink-muted">· {tip.field}</span>
        </h2>
        <button
          type="button"
          onClick={() => setOffset((o) => o + 1)}
          aria-label="Show another tip"
          className="ml-auto flex size-6 items-center justify-center rounded-badge text-ink-muted transition-colors hover:bg-ink-raised hover:text-ink-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
        </button>
      </div>
      <p className="relative mt-2 text-label">Ask about {tip.label.charAt(0).toLowerCase() + tip.label.slice(1)}</p>
      <p className="relative mt-1 line-clamp-2 text-caption text-ink-muted lg:[@media(max-height:800px)]:hidden">{tip.why}</p>
    </section>
  );
}
