export const siteConfig = {
  name: "Closely",
  tagline: "Turn Every Conversation Into an Opportunity.",
  description:
    "Turn every conversation into an opportunity. Closely analyzes your sales calls and surfaces buying signals, objections and missed revenue, each backed by quotes from the transcript.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
} as const;

export const marketingNav = [
  { label: "Product", href: "/#product" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Pricing", href: "/#pricing" },
  { label: "FAQ", href: "/#faq" },
] as const;
