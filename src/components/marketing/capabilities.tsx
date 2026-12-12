import { IconTile } from "@/components/marketing/mock";
import { SectionHeading } from "@/components/marketing/section-heading";
import { findingCategories } from "@/config/findings";

const neutralTones = ["brand", "indigo", "violet", "sky"] as const;

function toneFor(tone: "neutral" | "success" | "warning" | "danger", i: number) {
  return tone === "neutral" ? neutralTones[i % neutralTones.length] : tone;
}

export function Capabilities() {
  return (
    <section id="capabilities" className="scroll-mt-20 py-24 md:py-32">
      <div className="mx-auto max-w-[1240px] px-5 lg:px-8">
        <SectionHeading
          eyebrow="One report, twelve lenses"
          title="Everything a great sales manager would catch"
          description="Paste a transcript and get a structured report in under a minute."
        />
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {findingCategories.map((c, i) => (
            <div
              key={c.id}
              className="group rounded-card border bg-card p-6 shadow-card transition-[box-shadow,transform,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-border-strong hover:shadow-card-hover"
            >
              <IconTile icon={c.icon} tone={toneFor(c.tone, i)} />
              <h3 className="mt-5 text-heading text-foreground">{c.label}</h3>
              <p className="mt-1.5 text-body text-muted-foreground">{c.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
