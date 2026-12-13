"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { ArrowUpRight, Check, ListChecks } from "lucide-react";

import type { ActionPlan } from "@/lib/data/types";
import { cn } from "@/lib/utils";

const EVENT = "closely:next-up";
const keyFor = (id: string) => `closely:next-up:${id}`;

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(EVENT, cb);
  };
}

/** Ticked items, kept in this browser only (nothing is sent to the server). */
function useDone(analysisId: string): [Set<number>, (i: number) => void] {
  const raw = useSyncExternalStore(
    subscribe,
    () => window.localStorage.getItem(keyFor(analysisId)) ?? "",
    () => ""
  );
  const done = new Set(raw ? raw.split(",").map(Number).filter(Number.isFinite) : []);
  const toggle = (i: number) => {
    const next = new Set(done);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    window.localStorage.setItem(keyFor(analysisId), [...next].join(","));
    window.dispatchEvent(new Event(EVENT));
  };
  return [done, toggle];
}

/**
 * "Next up": the latest deal brief's top three priorities as a checklist.
 * Ticks are stored per analysis in localStorage.
 */
export function NextUp({ plan, onNavigate }: { plan: ActionPlan; onNavigate?: () => void }) {
  const [done, toggle] = useDone(plan.analysisId);
  const count = plan.items.filter((_, i) => done.has(i)).length;
  const pct = (count / plan.items.length) * 100;

  return (
    <section aria-labelledby="next-up-title" className="relative overflow-hidden rounded-card border bg-card p-3.5 shadow-xs">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-brand-subtle to-transparent" aria-hidden="true" />
      <div className="relative flex items-center gap-2">
        <span className="flex size-6 items-center justify-center rounded-badge bg-brand text-ink-foreground" aria-hidden="true">
          <ListChecks className="size-3.5" />
        </span>
        <h2 id="next-up-title" className="text-label text-foreground">
          Next up
        </h2>
        <span className="ml-auto text-caption text-muted-foreground tabular">
          {count}/{plan.items.length}
        </span>
      </div>
      <Link
        href={`/analyses/${plan.analysisId}`}
        onClick={onNavigate}
        className="relative mt-1 flex items-center gap-1 truncate rounded-badge text-caption text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-ring"
        title={plan.title}
      >
        <span className="truncate">{plan.prospectCompany ?? plan.title}</span>
        <ArrowUpRight className="size-3 shrink-0" aria-hidden="true" />
      </Link>

      <div className="relative mt-2.5 h-1 overflow-hidden rounded-full bg-muted" aria-hidden="true">
        <div className="h-full rounded-full bg-brand transition-[width] duration-300 ease-out" style={{ width: `${pct}%` }} />
      </div>

      <ul className="relative mt-3 space-y-1.5">
        {plan.items.map((item, i) => {
          const checked = done.has(i);
          return (
            <li key={i}>
              <label className="group flex cursor-pointer items-start gap-2.5">
                <input type="checkbox" className="peer sr-only" checked={checked} onChange={() => toggle(i)} />
                <span
                  className={cn(
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-badge border transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring",
                    checked ? "border-brand bg-brand text-ink-foreground" : "border-border-strong bg-background group-hover:border-brand"
                  )}
                  aria-hidden="true"
                >
                  {checked && <Check className="size-3" strokeWidth={3} />}
                </span>
                <span className="flex min-w-0 flex-1 items-baseline gap-2">
                  <span className={cn("min-w-0 flex-1 truncate text-caption text-foreground", checked && "text-muted-foreground line-through")} title={item.action}>
                    {item.action}
                  </span>
                  {item.timing && <span className="max-w-[40%] shrink-0 truncate text-caption text-tertiary-foreground">{item.timing}</span>}
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
