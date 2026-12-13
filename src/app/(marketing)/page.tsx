import { Capabilities } from "@/components/marketing/capabilities";
import { Evidence } from "@/components/marketing/evidence";
import { Faq } from "@/components/marketing/faq";
import { FinalCta } from "@/components/marketing/final-cta";
import { Hero } from "@/components/marketing/hero";
import { HowItWorks } from "@/components/marketing/how-it-works";
import { IndustryStrip } from "@/components/marketing/industry-strip";
import { Pricing } from "@/components/marketing/pricing";
import { ProductTour } from "@/components/marketing/product-tour";

export default function HomePage() {
  return (
    <>
      <Hero />
      <IndustryStrip />
      <HowItWorks />
      <ProductTour />
      <Evidence />
      <Capabilities />
      <Pricing />
      <Faq />
      <FinalCta />
    </>
  );
}
