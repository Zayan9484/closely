"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { CheckoutEventNames, initializePaddle, type Paddle, type PaddleEventData } from "@paddle/paddle-js";
import { CircleCheck, Clock, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { changePlan, getCurrentPlan, startCheckout } from "@/app/actions/billing";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getPlan, type PlanId } from "@/lib/plans";

/** Poll the plan every 2s for up to 60s after checkout or a plan change. */
const POLL_EVERY_MS = 2_000;
const POLL_FOR_MS = 60_000;

type Phase =
  | { kind: "idle" }
  | { kind: "confirming"; target: PlanId; reason: "checkout" | "change" }
  | { kind: "done"; plan: PlanId }
  | { kind: "slow" };

type CheckoutContextValue = {
  phase: Phase;
  busyPriceId: string | null;
  checkout: (priceId: string) => void;
  change: (priceId: string, target: PlanId) => void;
};

const CheckoutContext = createContext<CheckoutContextValue | null>(null);

function useCheckout() {
  const value = useContext(CheckoutContext);
  if (!value) throw new Error("Billing buttons must be inside <BillingCheckoutProvider>.");
  return value;
}

/**
 * Paddle.js overlay checkout for /billing. The client never changes a plan:
 * after Paddle reports a completed checkout (or accepts a plan change) this
 * only polls the server until the verified webhook has updated the plan.
 */
export function BillingCheckoutProvider({
  client,
  children,
}: {
  client: { token: string; environment: "sandbox" | "production" };
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { resolvedTheme } = useTheme();
  const paddleRef = useRef<Paddle | null>(null);
  const pendingTarget = useRef<PlanId | null>(null);
  const pollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [busyPriceId, setBusyPriceId] = useState<string | null>(null);

  const stopPolling = useCallback(() => {
    if (pollTimer.current) clearTimeout(pollTimer.current);
    pollTimer.current = null;
  }, []);

  const confirm = useCallback(
    (target: PlanId, reason: "checkout" | "change") => {
      stopPolling();
      setPhase({ kind: "confirming", target, reason });
      const startedAt = Date.now();
      const tick = async () => {
        let plan: PlanId | null = null;
        try {
          plan = (await getCurrentPlan())?.plan ?? null;
        } catch {
          // Network blip: keep polling until the deadline.
        }
        if (plan === target) {
          stopPolling();
          setPhase({ kind: "done", plan });
          toast.success(`You're on ${getPlan(plan).name}`);
          router.refresh();
          return;
        }
        if (Date.now() - startedAt + POLL_EVERY_MS > POLL_FOR_MS) {
          stopPolling();
          setPhase({ kind: "slow" });
          return;
        }
        pollTimer.current = setTimeout(tick, POLL_EVERY_MS);
      };
      pollTimer.current = setTimeout(tick, POLL_EVERY_MS);
    },
    [router, stopPolling]
  );

  const onPaddleEvent = useCallback(
    (event: PaddleEventData) => {
      if (event.name === CheckoutEventNames.CHECKOUT_COMPLETED && pendingTarget.current) {
        const target = pendingTarget.current;
        pendingTarget.current = null;
        paddleRef.current?.Checkout.close();
        confirm(target, "checkout");
      }
      if (event.name === CheckoutEventNames.CHECKOUT_CLOSED) setBusyPriceId(null);
    },
    [confirm]
  );
  const onPaddleEventRef = useRef(onPaddleEvent);
  useEffect(() => {
    onPaddleEventRef.current = onPaddleEvent;
  }, [onPaddleEvent]);

  // Load Paddle.js once, up front, so the overlay opens without a delay.
  useEffect(() => {
    let cancelled = false;
    initializePaddle({
      token: client.token,
      environment: client.environment,
      eventCallback: (event) => onPaddleEventRef.current(event),
    })
      .then((paddle) => {
        if (!cancelled && paddle) paddleRef.current = paddle;
      })
      .catch(() => {
        // Shown when the user clicks Upgrade (script blocked or offline).
      });
    return () => {
      cancelled = true;
    };
  }, [client.token, client.environment]);

  useEffect(() => stopPolling, [stopPolling]);

  const checkout = useCallback(
    (priceId: string) => {
      setBusyPriceId(priceId);
      void (async () => {
        const result = await startCheckout(priceId);
        if (!result.ok) {
          setBusyPriceId(null);
          toast.error(result.message);
          return;
        }
        const paddle = paddleRef.current;
        if (!paddle) {
          setBusyPriceId(null);
          toast.error("Checkout couldn't load. Check your connection or ad blocker, then try again.");
          return;
        }
        pendingTarget.current = result.plan;
        paddle.Checkout.open({
          items: [{ priceId: result.priceId, quantity: 1 }],
          customer: { email: result.email },
          customData: { user_id: result.userId },
          // Overlay looks are set here and by one brand colour in Paddle
          // (Checkout > Checkout configuration > Styling; see README).
          settings: {
            displayMode: "overlay",
            variant: "one-page",
            theme: resolvedTheme === "dark" ? "dark" : "light",
            allowLogout: false,
            // No coupons in Closely yet: don't show a field that can't be used.
            showAddDiscounts: false,
          },
        });
      })();
    },
    [resolvedTheme]
  );

  const change = useCallback(
    (priceId: string, target: PlanId) => {
      setBusyPriceId(priceId);
      void (async () => {
        const result = await changePlan(priceId);
        setBusyPriceId(null);
        if (!result.ok) {
          toast.error(result.message);
          return;
        }
        confirm(target, "change");
      })();
    },
    [confirm]
  );

  return (
    <CheckoutContext.Provider value={{ phase, busyPriceId, checkout, change }}>
      <div className="space-y-4">
        <CheckoutStatus phase={phase} />
        {children}
      </div>
    </CheckoutContext.Provider>
  );
}

function CheckoutStatus({ phase }: { phase: Phase }) {
  if (phase.kind === "idle") return <div aria-live="polite" className="sr-only" />;
  if (phase.kind === "confirming") {
    return (
      <Alert variant="info" aria-live="polite">
        <Loader2 className="animate-spin" aria-hidden="true" />
        <AlertTitle>{phase.reason === "checkout" ? "Confirming your upgrade…" : "Confirming your plan change…"}</AlertTitle>
        <AlertDescription>
          Waiting for Paddle to confirm the payment. Your plan updates here as soon as it does, usually within a few seconds.
        </AlertDescription>
      </Alert>
    );
  }
  if (phase.kind === "done") {
    const plan = getPlan(phase.plan);
    return (
      <Alert variant="success" aria-live="polite">
        <CircleCheck aria-hidden="true" />
        <AlertTitle>You&apos;re on {plan.name}</AlertTitle>
        <AlertDescription>{plan.analysesPerMonth} analyses per month, starting now.</AlertDescription>
      </Alert>
    );
  }
  return (
    <Alert variant="warning" aria-live="polite">
      <Clock aria-hidden="true" />
      <AlertTitle>This is taking longer than usual</AlertTitle>
      <AlertDescription>Refresh in a minute. If you were charged, your plan will update once Paddle confirms it.</AlertDescription>
    </Alert>
  );
}

/** Upgrade from Free: opens Paddle's overlay checkout. */
export function CheckoutButton({ priceId, label }: { priceId: string; label: string }) {
  const { busyPriceId, phase, checkout } = useCheckout();
  const busy = busyPriceId === priceId;
  return (
    <Button
      className="w-full"
      size="lg"
      disabled={busyPriceId !== null || phase.kind === "confirming"}
      onClick={() => checkout(priceId)}
    >
      {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
      {label}
    </Button>
  );
}

/** Switch an active subscription to another plan, after a confirmation that says how it's billed. */
export function ChangePlanButton({
  priceId,
  from,
  to,
}: {
  priceId: string;
  from: PlanId;
  to: PlanId;
}) {
  const { busyPriceId, phase, change } = useCheckout();
  const [open, setOpen] = useState(false);
  const target = getPlan(to);
  const current = getPlan(from);
  const upgrade = target.priceMonthly > current.priceMonthly;
  const busy = busyPriceId === priceId;

  return (
    <>
      <Button
        className="w-full"
        size="lg"
        variant={upgrade ? "default" : "secondary"}
        disabled={busyPriceId !== null || phase.kind === "confirming"}
        onClick={() => setOpen(true)}
      >
        {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
        {upgrade ? `Upgrade to ${target.name}` : `Switch to ${target.name}`}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {upgrade ? `Upgrade to ${target.name}?` : `Switch to ${target.name}?`}
            </DialogTitle>
            <DialogDescription>
              {upgrade
                ? `You'll get ${target.analysesPerMonth} analyses a month right away. Paddle charges the prorated difference for the rest of this billing period now, then $${target.priceMonthly}/month.`
                : `Nothing is charged now. Your allowance drops to ${target.analysesPerMonth} analyses a month once Paddle confirms the change, the unused part of ${current.name} is credited to your next bill, and from then on you pay $${target.priceMonthly}/month.`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary">Cancel</Button>
            </DialogClose>
            <Button
              onClick={() => {
                setOpen(false);
                change(priceId, to);
              }}
            >
              {upgrade ? "Upgrade" : "Switch plan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
