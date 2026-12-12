import { Capabilities } from "@/components/marketing/capabilities";
import { Evidence } from "@/components/marketing/evidence";
import { Faq } from "@/components/marketing/faq";
import { FinalCta } from "@/components/marketing/final-cta";
import { Hero } from "@/components/marketing/hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { Pricing } from "@/components/marketing/pricing";
import { Showcase } from "@/components/marketing/showcase";

export default function HomePage() {
  return (
    <>
      <Hero />
      <Showcase />
      <Capabilities />
      <Evidence />
      <HowItWorks />
      <Pricing />
      <Faq />
      <FinalCta />
    </>
  );
}
