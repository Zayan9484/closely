import { Capabilities } from "@/components/marketing/capabilities";
import { Evidence } from "@/components/marketing/evidence";
import { Faq } from "@/components/marketing/faq";
import { FeatureBlocks } from "@/components/marketing/feature-blocks";
import { FinalCta } from "@/components/marketing/final-cta";
import { Hero } from "@/components/marketing/hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { IndustryStrip } from "@/components/marketing/industry-strip";
import { Pricing } from "@/components/marketing/pricing";
import { Solutions } from "@/components/marketing/solutions";

export default function HomePage() {
  return (
    <>
      <Hero />
      <IndustryStrip />
      <div className="py-24 md:py-32">
        <FeatureBlocks />
      </div>
      <Evidence />
      <Capabilities />
      <Solutions />
      <HowItWorks />
      <Pricing />
      <Faq />
      <FinalCta />
    </>
  );
}
