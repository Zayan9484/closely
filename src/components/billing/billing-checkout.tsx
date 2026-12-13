"use client";

import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { CheckoutEventNames, initializePaddle, type Paddle, type PaddleEventData } from "@paddle/paddle-js";
import { CircleAlert, CircleCheck, Clock, CreditCard, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { changePlan, getCurrentPlan, previewPlanChange, startCheckout, type PlanChangePreview } from "@/app/actions/billing";
import { ManageBillingButton } from "@/components/billing/manage-billing-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate } from "@/lib/dates";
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
  /** Start waiting for the webhook after Paddle accepted a plan change. */
  confirmChange: (target: PlanId) => void;
  setBusyPriceId: (priceId: string | null) => void;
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
          customData: result.customData,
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

  const confirmChange = useCallback((target: PlanId) => confirm(target, "change"), [confirm]);

  return (
    <CheckoutContext.Provider value={{ phase, busyPriceId, checkout, confirmChange, setBusyPriceId }}>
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

/**
 * Switch an active subscription to another plan. Before anything is charged
 * the dialog shows Paddle's preview (amount now, next bill, card on file,
 * with a way to use a different card) and asks for the account password,
 * which the server checks again.
 */
export function ChangePlanButton({ priceId, from, to }: { priceId: string; from: PlanId; to: PlanId }) {
  const { busyPriceId, phase, confirmChange, setBusyPriceId } = useCheckout();
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<PlanChangePreview | null>(null);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const passwordId = useId();
  const formId = useId();
  const errorId = useId();
  const target = getPlan(to);
  const current = getPlan(from);
  const upgrade = target.priceMonthly > current.priceMonthly;
  const ready = preview?.ok === true;

  function openDialog() {
    setOpen(true);
    setPreview(null);
    setPassword("");
    setError(null);
    void previewPlanChange(priceId).then(setPreview, () =>
      setPreview({ ok: false, message: "We couldn't reach Paddle. Check your connection and try again." })
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!ready || submitting) return;
    setSubmitting(true);
    setError(null);
    setBusyPriceId(priceId);
    const result = await changePlan({ priceId, password, expectedChargeNow: preview.chargeNow }).catch(() => ({
      ok: false as const,
      code: "unknown" as const,
      message: "We couldn't confirm the result. We'll keep checking; your plan updates here if the change went through.",
    }));
    setBusyPriceId(null);
    setSubmitting(false);
    if (result.ok) {
      setOpen(false);
      confirmChange(to);
      return;
    }
    if ("code" in result && result.code === "unknown") {
      // The outcome isn't known: watch for the webhook instead of claiming nothing happened.
      setOpen(false);
      toast.warning(result.message);
      confirmChange(to);
      return;
    }
    setError(result.message);
    setPassword("");
    if ("code" in result && result.code === "price_changed") {
      setPreview(null);
      void previewPlanChange(priceId).then(setPreview, () =>
        setPreview({ ok: false, message: "We couldn't reach Paddle. Check your connection and try again." })
      );
    }
  }

  const busy = busyPriceId === priceId;
  const nextDate = ready && preview.nextDate ? formatDate(preview.nextDate) : null;

  return (
    <>
      <Button
        className="w-full"
        size="lg"
        variant={upgrade ? "default" : "secondary"}
        disabled={busyPriceId !== null || phase.kind === "confirming"}
        onClick={openDialog}
      >
        {busy && <Loader2 className="animate-spin" aria-hidden="true" />}
        {upgrade ? `Upgrade to ${target.name}` : `Switch to ${target.name}`}
      </Button>
      <Dialog open={open} onOpenChange={(o) => !submitting && setOpen(o)}>
        <DialogContent>
          {/* The fields point at this form with form=…: the "Use a different card" button is a form of its own and can't be nested. */}
          <form id={formId} onSubmit={submit} className="hidden" />
            <DialogHeader>
              <DialogTitle>{upgrade ? `Upgrade to ${target.name}` : `Switch to ${target.name}`}</DialogTitle>
              <DialogDescription>
                {upgrade
                  ? `${target.analysesPerMonth} analyses a month, starting as soon as the payment goes through.`
                  : `Your allowance becomes ${target.analysesPerMonth} analyses a month once Paddle confirms the change.`}
              </DialogDescription>
            </DialogHeader>

            {!preview ? (
              <div className="space-y-2" aria-busy="true" aria-label="Getting the price from Paddle">
                <Skeleton className="h-16" />
                <Skeleton className="h-10" />
              </div>
            ) : !preview.ok ? (
              <Alert variant="destructive">
                <CircleAlert aria-hidden="true" />
                <AlertDescription>{preview.message}</AlertDescription>
              </Alert>
            ) : (
              <div className="space-y-4">
                <dl className="divide-y rounded-control border bg-background px-4">
                  <div className="flex items-baseline justify-between gap-4 py-3">
                    <dt className="text-meta text-muted-foreground">Charged now</dt>
                    <dd className="text-right text-subheading text-foreground tabular">
                      {preview.chargeNow ?? "Nothing"}
                      {preview.chargeNow && <span className="block text-caption text-muted-foreground">prorated for this period</span>}
                    </dd>
                  </div>
                  {preview.creditNext && (
                    <div className="flex items-baseline justify-between gap-4 py-3">
                      <dt className="text-meta text-muted-foreground">Credit on your next bill</dt>
                      <dd className="text-right text-subheading text-foreground tabular">{preview.creditNext}</dd>
                    </div>
                  )}
                  {preview.nextAmount && (
                    <div className="flex items-baseline justify-between gap-4 py-3">
                      <dt className="text-meta text-muted-foreground">Next bill{nextDate ? `, ${nextDate}` : ""}</dt>
                      <dd className="text-right text-subheading text-foreground tabular">{preview.nextAmount}</dd>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-4 py-3">
                    <dt className="text-meta text-muted-foreground">Paid with</dt>
                    <dd className="flex items-center gap-2 text-right text-subheading text-foreground">
                      <CreditCard className="size-4 text-muted-foreground" aria-hidden="true" />
                      {preview.card ? `${preview.card.brand} •••• ${preview.card.last4}` : "Card on file"}
                    </dd>
                  </div>
                </dl>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-meta text-muted-foreground">Want to pay with a different card?</p>
                  <ManageBillingButton target="payment_method" label="Use a different card" size="sm" variant="secondary" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={passwordId}>Confirm with your password</Label>
                  <Input
                    id={passwordId}
                    form={formId}
                    type="password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={error ? errorId : undefined}
                    disabled={submitting}
                  />
                  {error && (
                    <p id={errorId} role="alert" className="text-meta text-destructive-text">
                      {error}
                    </p>
                  )}
                </div>
              </div>
            )}

            <DialogFooter>
              <DialogClose asChild>
                <Button type="button" variant="secondary" disabled={submitting}>
                  Cancel
                </Button>
              </DialogClose>
              <Button type="submit" form={formId} disabled={!ready || !password || submitting}>
                {submitting && <Loader2 className="animate-spin" aria-hidden="true" />}
                {ready && preview.chargeNow ? `Pay ${preview.chargeNow} and upgrade` : upgrade ? "Upgrade" : "Switch plan"}
              </Button>
            </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
