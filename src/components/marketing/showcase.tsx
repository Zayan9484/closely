import Image from "next/image";
import { Activity, ClipboardCheck, GraduationCap } from "lucide-react";

import { SectionHeading } from "@/components/marketing/section-heading";

import callPhoto from "../../../public/images/landing-video-call.jpg";

const points = [
  {
    icon: Activity,
    title: "Read the room after the call",
    body: "See where the customer warmed up or cooled off, and whether the call moved the deal forward.",
  },
  {
    icon: ClipboardCheck,
    title: "Know what's still unqualified",
    body: "Budget, authority, need and timeline, each marked confirmed, partial or unknown, with the question to ask next.",
  },
  {
    icon: GraduationCap,
    title: "Coach from real moments",
    body: "A call score across five skills, talk-time balance, and the exact turns behind every piece of feedback.",
  },
];

/** Photo band: the human side of the product, next to what Closely adds to every call. */
export function Showcase() {
  return (
    <section className="border-t py-16 md:py-24">
      <div className="mx-auto grid max-w-[1200px] items-center gap-10 px-5 lg:grid-cols-2 lg:gap-16 lg:px-10">
        <div className="relative overflow-hidden rounded-card border bg-muted">
          <Image
            src={callPhoto}
            alt="A seller on a video call with four prospects, seen over their shoulder"
            sizes="(min-width: 1024px) 540px, 100vw"
            placeholder="blur"
            className="aspect-[5/4] h-auto w-full object-cover"
            priority={false}
          />
        </div>
        <div>
          <SectionHeading
            align="left"
            eyebrow="Built for real conversations"
            title="Understand every call, not just transcribe it"
            description="Your recorder captures the words. Closely tells you what they mean for the deal and what to do about it."
          />
          <ul className="mt-8 space-y-5">
            {points.map((p) => (
              <li key={p.title} className="flex gap-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-control border bg-card" aria-hidden="true">
                  <p.icon className="size-4.5 text-foreground" />
                </span>
                <div>
                  <h3 className="text-subheading text-foreground">{p.title}</h3>
                  <p className="mt-1 text-body text-muted-foreground">{p.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
