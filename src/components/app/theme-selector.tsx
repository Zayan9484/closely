"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";

import { cn } from "@/lib/utils";

const options = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

const noopSubscribe = () => () => {};

export function ThemeSelector() {
  const { theme, setTheme } = useTheme();
  // The stored theme is only known in the browser; avoid a hydration mismatch.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  return (
    <div role="radiogroup" aria-label="Theme" className="grid max-w-md grid-cols-3 gap-2">
      {options.map((opt) => {
        const selected = mounted && theme === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(opt.value)}
            className={cn(
              "flex flex-col items-center gap-2 rounded-xl border bg-card px-3 py-4 text-sm font-medium transition-colors outline-none hover:bg-surface focus-visible:ring-3 focus-visible:ring-ring/50",
              selected && "border-brand/50 bg-brand-subtle/40 ring-1 ring-brand/30 hover:bg-brand-subtle/50"
            )}
          >
            <opt.icon className={cn("size-5 text-muted-foreground", selected && "text-brand")} aria-hidden="true" />
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
