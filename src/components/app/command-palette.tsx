"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import {
  CornerDownLeft,
  CreditCard,
  FileText,
  LayoutDashboard,
  Moon,
  PhoneCall,
  Plug,
  Search,
  Settings,
  Sparkles,
  SquarePen,
  type LucideIcon,
} from "lucide-react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const OPEN_EVENT = "closely:open-search";

/** Opens the command palette from anywhere (the sidebar and mobile search buttons). */
export function openCommandPalette() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

export type PaletteAnalysis = { id: string; title: string; prospectCompany: string | null; status: string };
export type PaletteSample = { id: string; title: string; industry: string };

type Item = {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  keywords: string;
  run: () => void;
};

/** The sidebar's search field: looks like an input, opens the palette. */
export function SearchButton({ className }: { className?: string }) {
  return (
    <button
      type="button"
      onClick={openCommandPalette}
      className={cn(
        "flex h-9 w-full items-center gap-2.5 rounded-control border bg-background px-3 text-label text-muted-foreground shadow-xs transition-colors duration-150 outline-hidden hover:border-border-strong hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring",
        className
      )}
    >
      <Search className="size-4 shrink-0" aria-hidden="true" />
      <span className="flex-1 text-left">Search…</span>
      <kbd className="rounded-badge border bg-card px-1.5 py-0.5 text-mono-meta text-muted-foreground">Ctrl K</kbd>
    </button>
  );
}

/**
 * Command palette (Ctrl/⌘ K): find an analysis by title or company, jump to
 * any page, load a sample transcript or switch theme. Arrow keys move,
 * Enter runs, Esc closes.
 */
export function CommandPalette({ analyses, samples }: { analyses: PaletteAnalysis[]; samples: PaletteSample[] }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  const show = useCallback(() => {
    setQuery("");
    setIndex(0);
    setOpen(true);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_EVENT, show);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_EVENT, show);
    };
  }, [show]);

  const items = useMemo<Item[]>(() => {
    const go = (href: string) => () => {
      setOpen(false);
      router.push(href);
    };
    return [
      ...analyses.map((a) => ({
        id: `a-${a.id}`,
        group: "Analyses",
        label: a.title,
        hint: [a.prospectCompany, a.status === "processing" ? "Processing" : a.status === "failed" ? "Failed" : null].filter(Boolean).join(" · "),
        icon: FileText,
        keywords: `${a.title} ${a.prospectCompany ?? ""}`,
        run: go(`/analyses/${a.id}`),
      })),
      { id: "p-dashboard", group: "Go to", label: "Dashboard", icon: LayoutDashboard, keywords: "dashboard home", run: go("/dashboard") },
      { id: "p-new", group: "Go to", label: "New analysis", icon: SquarePen, keywords: "new analysis transcript paste", run: go("/analyses/new") },
      { id: "p-analyses", group: "Go to", label: "All analyses", icon: FileText, keywords: "analyses history reports", run: go("/analyses") },
      { id: "p-calls", group: "Go to", label: "Calls", icon: PhoneCall, keywords: "calls retell imported voice agent", run: go("/calls") },
      { id: "p-integrations", group: "Go to", label: "Integrations", icon: Plug, keywords: "integrations retell connect api key", run: go("/integrations") },
      { id: "p-billing", group: "Go to", label: "Billing", icon: CreditCard, keywords: "billing plan usage", run: go("/billing") },
      { id: "p-settings", group: "Go to", label: "Settings", icon: Settings, keywords: "settings profile", run: go("/settings") },
      ...samples.map((s) => ({
        id: `s-${s.id}`,
        group: "Try a sample",
        label: s.title,
        hint: s.industry,
        icon: Sparkles,
        keywords: `sample ${s.title} ${s.industry}`,
        run: go(`/analyses/new?sample=${s.id}`),
      })),
      {
        id: "t-theme",
        group: "Preferences",
        label: resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme",
        icon: Moon,
        keywords: "theme dark light mode",
        run: () => {
          setTheme(resolvedTheme === "dark" ? "light" : "dark");
          setOpen(false);
        },
      },
    ];
  }, [analyses, samples, resolvedTheme, setTheme, router]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) => i.keywords.toLowerCase().includes(q) || i.label.toLowerCase().includes(q));
  }, [items, query]);

  const active = Math.min(index, Math.max(filtered.length - 1, 0));

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      filtered[active]?.run();
    }
  };

  let lastGroup = "";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className="top-[18%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-[600px]">
        <DialogTitle className="sr-only">Search</DialogTitle>
        <DialogDescription className="sr-only">Find an analysis, jump to a page or run an action.</DialogDescription>
        <div className="flex items-center gap-3 border-b px-4">
          <Search className="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setIndex(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="Search analyses, pages and actions…"
            aria-label="Search"
            aria-controls="command-list"
            aria-activedescendant={filtered[active] ? `cmd-${filtered[active].id}` : undefined}
            className="h-13 flex-1 bg-transparent text-prose text-foreground outline-hidden placeholder:text-muted-foreground"
          />
          <kbd className="rounded-badge border bg-muted px-1.5 py-0.5 text-mono-meta text-muted-foreground">Esc</kbd>
        </div>

        <div ref={listRef} id="command-list" role="listbox" aria-label="Results" className="max-h-[360px] overflow-y-auto p-2">
          {filtered.length === 0 && <p className="px-3 py-10 text-center text-body text-muted-foreground">No results for &ldquo;{query}&rdquo;</p>}
          {filtered.map((item, i) => {
            const header = item.group !== lastGroup ? item.group : null;
            lastGroup = item.group;
            return (
              <div key={item.id}>
                {header && <p className="px-3 pt-3 pb-1.5 text-eyebrow text-tertiary-foreground">{header}</p>}
                <div
                  id={`cmd-${item.id}`}
                  role="option"
                  aria-selected={i === active}
                  data-index={i}
                  onMouseMove={() => setIndex(i)}
                  onClick={item.run}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-control px-3 py-2.5",
                    i === active ? "bg-brand-subtle text-foreground" : "text-foreground"
                  )}
                >
                  <item.icon className={cn("size-4 shrink-0", i === active ? "text-brand-text" : "text-muted-foreground")} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-label">{item.label}</span>
                  {item.hint && <span className="shrink-0 truncate text-caption text-muted-foreground">{item.hint}</span>}
                  {i === active && <CornerDownLeft className="size-3.5 shrink-0 text-brand-text" aria-hidden="true" />}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-4 border-t bg-muted/50 px-4 py-2.5 text-caption text-muted-foreground">
          <span>
            <kbd className="text-mono-meta">↑↓</kbd> to move
          </span>
          <span>
            <kbd className="text-mono-meta">Enter</kbd> to open
          </span>
          <span>
            <kbd className="text-mono-meta">Esc</kbd> to close
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
