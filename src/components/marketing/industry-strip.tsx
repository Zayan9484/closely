import { domainPlaybooks, DOMAIN_IDS } from "@/config/domains";

/** "Built for" band under the hero: the fields Closely has discovery playbooks for. */
export function IndustryStrip() {
  return (
    <section aria-label="Who Closely is for" className="border-y bg-card/60">
      <div className="mx-auto flex max-w-[1240px] flex-col items-center gap-5 px-5 py-9 lg:px-8">
        <p className="shrink-0 text-eyebrow text-muted-foreground">Built for teams that sell expertise</p>
        <ul className="flex w-full flex-wrap items-center justify-center gap-x-10 gap-y-4">
          {DOMAIN_IDS.map((id) => {
            const d = domainPlaybooks[id];
            return (
              <li key={id} className="inline-flex items-center gap-2.5 text-heading text-muted-foreground">
                <d.icon className="size-5 text-foreground/70" aria-hidden="true" />
                {d.label}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
