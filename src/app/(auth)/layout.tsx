import Image from "next/image";

import { Logo } from "@/components/brand/logo";

import authPhoto from "../../../public/images/auth-professional.jpg";

const facts = [
  { value: "12", label: "insight types per call" },
  { value: "<1 min", label: "from transcript to report" },
  { value: "100%", label: "of quotes checked" },
];

/** The photo panel beside the auth forms (≥1024px). */
function AuthAside() {
  return (
    <aside className="relative hidden p-3 lg:sticky lg:top-0 lg:block lg:h-dvh">
      <div className="relative h-full overflow-hidden rounded-panel bg-ink">
        <Image
          src={authPhoto}
          alt="A professional in a tailored navy suit buttoning his jacket on a staircase"
          fill
          preload
          placeholder="blur"
          sizes="(min-width: 1024px) 52vw, 0px"
          className="object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-ink/10" aria-hidden="true" />
        <div className="absolute inset-0 bg-gradient-to-br from-brand/20 via-transparent to-indigo/20 mix-blend-overlay" aria-hidden="true" />
        <div className="absolute inset-x-0 bottom-0 p-10 text-ink-foreground xl:p-14">
          <h2 className="max-w-lg text-headline">Every sales call, turned into a clear next step.</h2>
          <p className="mt-3 max-w-md text-lead text-ink-foreground/80">
            Buying signals, risks and a follow-up email, each backed by the customer&apos;s own words.
          </p>
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-ink-foreground/15 pt-6">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="sr-only">{f.label}</dt>
                <dd>
                  <span className="block text-metric-sm text-ink-foreground">{f.value}</span>
                  <span className="mt-1 block text-meta text-ink-foreground/70">{f.label}</span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </aside>
  );
}

/** Split auth layout: form on the left, brand panel on the right from 1024px. */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh flex-1 bg-background lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <div className="relative flex flex-col px-5 py-8 sm:px-10">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-grid mask-fade-b opacity-60 lg:hidden" aria-hidden="true" />
        <Logo size="md" className="relative" />
        <main id="main" className="relative mx-auto my-auto w-full max-w-[400px] py-12">
          {children}
        </main>
      </div>
      <AuthAside />
    </div>
  );
}
