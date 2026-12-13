import { FieldPicker } from "@/components/marketing/field-picker";
import { IconTile } from "@/components/marketing/mock";
import { SectionHeading } from "@/components/marketing/section-heading";
import { findingCategories } from "@/config/findings";

const neutralTones = ["brand", "indigo", "violet", "sky"] as const;

function toneFor(tone: "neutral" | "success" | "warning" | "danger", i: number) {
  return tone === "neutral" ? neutralTones[i % neutralTones.length] : tone;
}

/** What's in a report, and the field playbooks it's scored against: one bento. */
export function Capabilities() {
  return (
    <section id="capabilities" className="scroll-mt-20 py-24 md:py-28">
      <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
        <SectionHeading eyebrow="What you get" title="Everything a great sales manager would catch" />
        <div className="reveal mt-14 grid gap-4 lg:grid-cols-5">
          <div className="flex flex-col rounded-panel border bg-card p-6 shadow-card sm:p-8 lg:col-span-3">
            <h3 className="text-card-title text-foreground">Twelve sections in every report</h3>
            <p className="mt-1.5 text-body text-muted-foreground">Each one backed by lines from the call.</p>
            <ul className="mt-6 grid flex-1 auto-rows-fr grid-cols-2 gap-2 sm:grid-cols-3">
              {findingCategories.map((c, i) => (
                <li
                  key={c.id}
                  title={c.description}
                  className="flex items-center gap-2.5 rounded-control border bg-background px-3 py-3 transition-[border-color,transform] duration-200 ease-out hover:-translate-y-0.5 hover:border-border-strong"
                >
                  <IconTile icon={c.icon} tone={toneFor(c.tone, i)} size="sm" />
                  <span className="min-w-0 text-meta leading-tight text-foreground">{c.label}</span>
                </li>
              ))}
            </ul>
          </div>

          <div id="solutions" className="scroll-mt-24 rounded-panel border bg-gradient-to-br from-brand-subtle via-card to-indigo-subtle p-6 shadow-card sm:p-8 lg:col-span-2">
            <h3 className="text-card-title text-foreground">Tuned to your field</h3>
            <p className="mt-1.5 text-body text-muted-foreground">Discovery is scored against what matters in your market.</p>
            <div className="mt-6">
              <FieldPicker />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
