"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type TourTab = {
  id: string;
  label: string;
  title: string;
  body: string;
  /** Rendered icon element (icons can't cross the server/client boundary as components). */
  icon: React.ReactNode;
  tint: string;
  visual: React.ReactNode;
};

const DWELL_MS = 7000;

/**
 * Product tour: a tab list beside a stage. It advances on its own until the
 * visitor picks a tab, pauses while hovered or focused, and follows the
 * landing-page anchors (#insights, #coaching…) used by the header menu.
 */
export function ProductTourTabs({ tabs, footer }: { tabs: TourTab[]; footer?: React.ReactNode }) {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [paused, setPaused] = useState(false);
  const [visible, setVisible] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const select = useCallback((i: number, focus = false) => {
    setActive(i);
    setAuto(false);
    if (focus) tabRefs.current[i]?.focus();
  }, []);

  // Follow #insights, #qualification… so menu links open the right tab.
  useEffect(() => {
    const fromHash = () => {
      const i = tabs.findIndex((t) => `#${t.id}` === window.location.hash);
      if (i >= 0) select(i);
    };
    fromHash();
    window.addEventListener("hashchange", fromHash);
    return () => window.removeEventListener("hashchange", fromHash);
  }, [tabs, select]);

  // Only run the timer while the tour is on screen, and never for reduced motion.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    // With reduced motion the tour never counts as visible, so it never advances.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const running = auto && visible && !paused;
  useEffect(() => {
    if (!running) return;
    const t = window.setTimeout(() => setActive((i) => (i + 1) % tabs.length), DWELL_MS);
    return () => window.clearTimeout(t);
  }, [running, active, tabs.length]);

  function onKeyDown(e: React.KeyboardEvent) {
    const last = tabs.length - 1;
    const next =
      e.key === "ArrowDown" || e.key === "ArrowRight"
        ? active === last
          ? 0
          : active + 1
        : e.key === "ArrowUp" || e.key === "ArrowLeft"
          ? active === 0
            ? last
            : active - 1
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : null;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  }

  return (
    <div
      ref={rootRef}
      className="grid items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
    >
      <div className="flex flex-col gap-6">
        <div role="tablist" aria-label="Product tour" aria-orientation="vertical" onKeyDown={onKeyDown} className="flex flex-col gap-2">
          {tabs.map((tab, i) => {
            const on = i === active;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[i] = el;
                }}
                id={`tour-tab-${tab.id}`}
                role="tab"
                type="button"
                aria-selected={on}
                aria-controls={`tour-panel-${tab.id}`}
                tabIndex={on ? 0 : -1}
                onClick={() => select(i)}
                className={cn(
                  "group relative overflow-hidden rounded-card border px-5 py-4 text-left transition-[background-color,border-color,box-shadow] duration-200 ease-out",
                  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
                  on ? "border-border bg-card shadow-card" : "border-transparent hover:bg-card/60"
                )}
              >
                <span className="flex items-center gap-3">
                  {tab.icon}
                  <span className={cn("text-heading", on ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")}>
                    {tab.label}
                  </span>
                </span>
                <span
                  className={cn(
                    "grid transition-[grid-template-rows,opacity] duration-300 ease-out",
                    on ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  )}
                >
                  <span className="overflow-hidden">
                    <span className="mt-3 block text-subheading text-foreground">{tab.title}</span>
                    <span className="mt-1 block text-body text-muted-foreground">{tab.body}</span>
                  </span>
                </span>
                {on && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-muted" aria-hidden="true">
                    <span
                      key={`${active}-${running}`}
                      className={cn("block h-full bg-brand", running ? "animate-fill" : auto ? "scale-x-0" : "")}
                      style={{ ["--fill-duration" as string]: `${DWELL_MS}ms` }}
                    />
                  </span>
                )}
              </button>
            );
          })}
        </div>
        {footer}
      </div>

      {/* Every panel shares one grid cell, so the stage keeps the tallest height and switching never shifts the page. */}
      <div className="grid">
        {tabs.map((tab, i) => {
          const on = i === active;
          return (
            <div
              key={tab.id}
              id={`tour-panel-${tab.id}`}
              role="tabpanel"
              aria-labelledby={`tour-tab-${tab.id}`}
              inert={!on}
              className={cn(
                "[grid-area:1/1] transition-[opacity,transform] duration-500 ease-out",
                on ? "opacity-100" : "pointer-events-none translate-y-2 opacity-0"
              )}
            >
              <div className={cn("relative h-full overflow-hidden rounded-panel border p-5 sm:p-8", tab.tint)}>
                <div className="pointer-events-none absolute inset-0 bg-dots opacity-60 mask-fade-radial" aria-hidden="true" />
                <div className="relative">{tab.visual}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
