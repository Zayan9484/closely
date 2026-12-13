import { domainPlaybooks, DOMAIN_IDS } from "@/config/domains";

/** "Built for" band under the hero: the fields Closely has discovery playbooks for, scrolling gently. */
export function IndustryStrip() {
  const items = DOMAIN_IDS.map((id) => domainPlaybooks[id]);
  return (
    <section aria-label="Who Closely is for" className="border-y bg-card/60">
      <div className="mx-auto flex max-w-[1240px] flex-col items-center gap-4 py-8 md:flex-row md:gap-10 md:px-8">
        <p className="shrink-0 px-5 text-eyebrow text-muted-foreground md:px-0">Built for teams that sell expertise</p>
        <div className="relative w-full min-w-0 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
          <ul className="flex w-max animate-marquee gap-10 pr-10 hover:[animation-play-state:paused]">
            {/* The list twice, so the scroll loops without a gap; the copy is hidden from screen readers. */}
            {[...items, ...items].map((d, i) => (
              <li
                key={`${d.id}-${i}`}
                aria-hidden={i >= items.length || undefined}
                className="inline-flex shrink-0 items-center gap-2.5 text-heading whitespace-nowrap text-muted-foreground"
              >
                <d.icon className="size-5 text-foreground/70" aria-hidden="true" />
                {d.label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
