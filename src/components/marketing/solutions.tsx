import { Check } from "lucide-react";

import { IconTile } from "@/components/marketing/mock";
import { SectionHeading } from "@/components/marketing/section-heading";
import { domainPlaybooks, DOMAIN_IDS } from "@/config/domains";

const tones = ["brand", "indigo", "violet", "sky", "success", "warning"] as const;

/** Domain playbooks: what each field's discovery is scored against. */
export function Solutions() {
  return (
    <section id="solutions" className="scroll-mt-20 border-t bg-card py-24 md:py-32">
      <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
        <SectionHeading
          eyebrow="Solutions"
          title="Discovery playbooks for your field"
          description="Closely recognizes what you sell and scores your discovery against the topics that matter in your market."
        />
        <div className="mt-14 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {DOMAIN_IDS.map((id, i) => {
            const d = domainPlaybooks[id];
            return (
              <article key={id} className="flex flex-col rounded-card border bg-background p-6 transition-shadow duration-200 hover:shadow-card-hover">
                <div className="flex items-center gap-3">
                  <IconTile icon={d.icon} tone={tones[i % tones.length]} />
                  <h3 className="text-card-title text-foreground">{d.label}</h3>
                </div>
                <ul className="mt-5 space-y-2.5">
                  {d.topics.slice(0, 4).map((t) => (
                    <li key={t.id} className="flex gap-2.5 text-body text-muted-foreground">
                      <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
                      {t.label}
                    </li>
                  ))}
                </ul>
                <p className="mt-auto pt-5 text-caption text-muted-foreground">
                  {d.topics.length} discovery topics checked on every call
                </p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
