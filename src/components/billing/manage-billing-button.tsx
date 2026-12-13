"use client";

import { useActionState, useEffect } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { openBillingPortal, openPaymentMethodUpdate, type PortalState } from "@/app/actions/billing";
import { Button } from "@/components/ui/button";

/**
 * Opens Paddle's customer portal in this tab: the overview (invoices, cancel)
 * or, with target="payment_method", the page for changing the card.
 */
export function ManageBillingButton({
  label = "Manage billing",
  variant = "secondary",
  size = "default",
  target = "overview",
  className,
}: {
  label?: string;
  variant?: "default" | "secondary" | "link";
  size?: "default" | "lg" | "sm";
  target?: "overview" | "payment_method";
  className?: string;
}) {
  const [state, action, pending] = useActionState<PortalState, FormData>(
    target === "payment_method" ? openPaymentMethodUpdate : openBillingPortal,
    { error: null }
  );

  useEffect(() => {
    if (state.error) toast.error(state.error);
  }, [state]);

  return (
    <form action={action} className={className}>
      <Button type="submit" variant={variant} size={size} disabled={pending} className="w-full">
        {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <ExternalLink aria-hidden="true" />}
        {label}
      </Button>
    </form>
  );
}
