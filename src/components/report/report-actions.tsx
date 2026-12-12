"use client";

import { useState, useTransition } from "react";
import { Copy, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteAnalysis } from "@/app/actions/analyses";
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
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

/** Copies the follow-up email to the clipboard. */
export function CopyEmailButton({ subject, body }: { subject: string; body: string }) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(`Subject: ${subject}\n\n${body}`);
      toast.success("Follow-up email copied");
    } catch {
      toast.error("Couldn't copy. Select the text and copy it manually.");
    }
  }
  return (
    <Button variant="secondary" onClick={copy}>
      <Copy data-icon="inline-start" />
      Copy email
    </Button>
  );
}

/** Delete with a confirmation dialog. Optionally redirects after deleting. */
export function DeleteAnalysisDialog({
  id,
  title,
  open,
  onOpenChange,
  redirectTo,
  onDeleted,
}: {
  id: string;
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  redirectTo?: string;
  onDeleted?: () => void;
}) {
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await deleteAnalysis(id, redirectTo);
      if (result?.status === "error") {
        toast.error(result.message);
        return;
      }
      onOpenChange(false);
      toast.success("Analysis deleted");
      onDeleted?.();
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !pending && onOpenChange(o)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this analysis?</DialogTitle>
          <DialogDescription>
            &ldquo;{title}&rdquo; and its transcript will be permanently deleted. This can&apos;t be undone. Deleting
            doesn&apos;t restore a used credit.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary" disabled={pending}>
              Cancel
            </Button>
          </DialogClose>
          <Button variant="destructiveSolid" onClick={confirm} loading={pending}>
            {pending ? "Deleting…" : "Delete analysis"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteAnalysisButton({ id, title }: { id: string; title: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Delete analysis" onClick={() => setOpen(true)}>
            <Trash2 />
          </Button>
        </TooltipTrigger>
        <TooltipContent>Delete analysis</TooltipContent>
      </Tooltip>
      <DeleteAnalysisDialog id={id} title={title} open={open} onOpenChange={setOpen} redirectTo="/analyses" />
    </>
  );
}
