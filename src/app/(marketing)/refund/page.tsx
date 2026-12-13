import type { Metadata } from "next";

import { LegalPage, type LegalSection } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Refund policy" };

const sections: LegalSection[] = [
  {
    heading: "Who handles refunds",
    body: (
      <p>
        Paid plans are sold by Paddle, our merchant of record. Refunds are issued by Paddle to the payment method you used, and
        Paddle&apos;s buyer terms apply alongside this policy.
      </p>
    ),
  },
  {
    heading: "Cancelling",
    body: (
      <p>
        You can cancel at any time in Billing → Manage billing. Cancelling stops future renewals; you keep your plan until the end of
        the period you already paid for, then move to the Free plan.
      </p>
    ),
  },
  {
    heading: "When you can get a refund",
    body: (
      <ul>
        <li>
          <strong>First payment:</strong> if Closely doesn&apos;t work for you, ask within 14 days of your first payment for a full
          refund.
        </li>
        <li>
          <strong>Charged by mistake:</strong> duplicate charges or charges after you cancelled are refunded in full.
        </li>
        <li>
          <strong>Renewals and unused time:</strong> we don&apos;t refund part of a month or unused analyses, except where the law
          requires it. Cancel before your renewal date to avoid the next charge.
        </li>
        <li>
          <strong>Plan changes:</strong> upgrades charge only the prorated difference; downgrades credit the unused part to your
          next bill instead of refunding it.
        </li>
      </ul>
    ),
  },
  {
    heading: "How to ask",
    body: (
      <p>
        Use the link in your Paddle receipt email, or Paddle&apos;s buyer support, and mention the order. Refunds usually appear
        within 5–10 business days, depending on your bank.
      </p>
    ),
  },
];

export default function RefundPage() {
  return (
    <LegalPage
      title="Refund policy"
      intro={<p>How cancelling and refunds work for Closely&apos;s paid plans.</p>}
      sections={sections}
    />
  );
}
