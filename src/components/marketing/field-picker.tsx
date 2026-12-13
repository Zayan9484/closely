"use client";

import { useState } from "react";
import { Check } from "lucide-react";

import { domainPlaybooks, DOMAIN_IDS, type DomainId } from "@/config/domains";
import { cn } from "@/lib/utils";

/** Pick a field to see the discovery topics Closely checks for it. */
export function FieldPicker() {
  const [id, setId] = useState<DomainId>(DOMAIN_IDS[0]);
  const d = domainPlaybooks[id];

  return (
    <div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a field">
        {DOMAIN_IDS.map((fid) => {
          const f = domainPlaybooks[fid];
          const on = fid === id;
          return (
            <button
              key={fid}
              type="button"
              aria-pressed={on}
              onClick={() => setId(fid)}
              className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-label transition-colors",
                "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
                on ? "border-brand bg-brand-subtle text-brand-text" : "bg-card text-muted-foreground hover:border-border-strong hover:text-foreground"
              )}
            >
              <f.icon className="size-3.5" aria-hidden="true" />
              {f.label}
            </button>
          );
        })}
      </div>
      <ul key={id} className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-1" aria-live="polite">
        {d.topics.slice(0, 6).map((t, i) => (
          <li
            key={t.id}
            className="flex animate-in items-center gap-2.5 rounded-control bg-muted px-3 py-2 text-meta text-foreground fade-in slide-in-from-bottom-1 fill-mode-both"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <Check className="size-3.5 shrink-0 text-brand" aria-hidden="true" />
            <span className="min-w-0 truncate">{t.label}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-caption text-muted-foreground">{d.topics.length} topics checked on every call</p>
    </div>
  );
}
