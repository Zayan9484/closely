"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, RefreshCw, Unplug } from "lucide-react";
import { toast } from "sonner";

import { connectRetell, disconnectRetell, syncRetell, type IntegrationState } from "@/app/actions/integrations";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Paste-a-key form. The key goes to the server once; it is never sent back. */
export function RetellConnectForm({ disabled = false }: { disabled?: boolean }) {
  const [state, action, pending] = useActionState<IntegrationState, FormData>(connectRetell, { status: "idle" });
  const error = state.status === "error" ? state.message : null;
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (state.status === "ok") toast.success(state.message);
  }, [state]);

  return (
    <form action={action} className="space-y-1.5">
      <Label htmlFor="retell-api-key">API key</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <Input
            id="retell-api-key"
            name="apiKey"
            type={visible ? "text" : "password"}
            autoComplete="off"
            spellCheck={false}
            required
            disabled={disabled || pending}
            placeholder="key_…"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "retell-api-key-error" : undefined}
            className="pr-10 font-mono"
          />
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            disabled={disabled}
            aria-label={visible ? "Hide API key" : "Show API key"}
            aria-pressed={visible}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-control text-muted-foreground transition-colors outline-hidden hover:text-foreground focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50"
          >
            {visible ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        </div>
        <Button type="submit" loading={pending} disabled={disabled}>
          {pending ? "Checking…" : "Connect"}
        </Button>
      </div>
      {error && (
        <p id="retell-api-key-error" className="text-meta text-destructive-text" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

/** Imports new calls. Shows the result as a toast and refreshes the page. */
export function SyncCallsButton({ variant = "secondary", className }: { variant?: "default" | "secondary"; className?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function sync() {
    startTransition(async () => {
      const result = await syncRetell();
      if (result.status === "error") {
        toast.error(result.message);
        return;
      }
      if (result.status === "ok") {
        const n = result.imported;
        const head = n === 0 ? "No new calls" : `Imported ${n} ${n === 1 ? "call" : "calls"}`;
        toast.success(result.more ? `${head}. Sync again to import more.` : `${head}.`);
      }
      router.refresh();
    });
  }

  return (
    <Button variant={variant} onClick={sync} loading={pending} className={className}>
      <RefreshCw data-icon="inline-start" />
      {pending ? "Syncing…" : "Sync calls"}
    </Button>
  );
}

/** Disconnect: deletes the stored key. Imported calls are kept unless the user chooses otherwise. */
export function DisconnectRetellButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [deleteCalls, setDeleteCalls] = useState(false);
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await disconnectRetell({ deleteCalls });
      if (result.status === "error") {
        toast.error(result.message);
        return;
      }
      if (result.status === "ok") toast.success(result.message);
      setOpen(false);
      router.refresh();
    });
  }

  const options = [
    { value: false, label: "Keep imported calls", hint: "You can still analyze them." },
    { value: true, label: "Delete imported calls", hint: "Reports you already created stay." },
  ];

  return (
    <>
      <Button
        variant="ghost"
        className="self-start text-muted-foreground hover:bg-destructive-subtle hover:text-destructive-text sm:self-auto"
        onClick={() => {
          setDeleteCalls(false);
          setOpen(true);
        }}
      >
        <Unplug data-icon="inline-start" />
        Disconnect
      </Button>
      <Dialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Disconnect Retell?</DialogTitle>
            <DialogDescription>Your API key is deleted from Closely. You can connect again at any time.</DialogDescription>
          </DialogHeader>
          <fieldset className="grid gap-2" disabled={pending}>
            <legend className="sr-only">Imported calls</legend>
            {options.map((o) => (
              <label
                key={String(o.value)}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-control border px-3.5 py-3 transition-colors",
                  deleteCalls === o.value ? "border-brand bg-brand-subtle" : "hover:bg-accent"
                )}
              >
                <input
                  type="radio"
                  name="imported-calls"
                  className="mt-0.5 size-4 accent-brand"
                  checked={deleteCalls === o.value}
                  onChange={() => setDeleteCalls(o.value)}
                />
                <span>
                  <span className="block text-label text-foreground">{o.label}</span>
                  <span className="block text-meta text-muted-foreground">{o.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="secondary" disabled={pending}>
                Cancel
              </Button>
            </DialogClose>
            <Button variant="destructiveSolid" onClick={confirm} loading={pending}>
              {pending ? "Disconnecting…" : "Disconnect"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
