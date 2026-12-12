export const siteConfig = {
  name: "CallProof",
  tagline: "Turn Every Conversation Into a Business Opportunity.",
  description:
    "CallProof analyses your sales conversations and surfaces buying signals, objections and missed revenue — every finding backed by evidence from the transcript.",
  url: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  supportEmail: "support@callproof.app",
} as const;

export const marketingNav = [
  { label: "Product", href: "/#product" },
  { label: "How it works", href: "/#how-it-works" },
  { label: "Pricing", href: "/#pricing" },
  { label: "FAQ", href: "/#faq" },
] as const;
