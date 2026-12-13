"use client";

import { useActionState, useEffect } from "react";
import { ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { openBillingPortal, type PortalState } from "@/app/actions/billing";
import { Button } from "@/components/ui/button";

/** Opens Paddle's customer portal (payment method, invoices, cancel) in this tab. */
export function ManageBillingButton({
  label = "Manage billing",
  variant = "secondary",
  size = "default",
  className,
}: {
  label?: string;
  variant?: "default" | "secondary";
  size?: "default" | "lg";
  className?: string;
}) {
  const [state, action, pending] = useActionState<PortalState, FormData>(openBillingPortal, { error: null });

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
