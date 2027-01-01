"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Spinner } from "@/components/ui/spinner";
import type { SessionActionResult } from "@/types";

type ConfirmActionButtonProps = {
  /** On the button that opens the dialog, and on the one that confirms. */
  label: string;
  /** Replaces the confirm label while the action runs, e.g. "Leaving…". */
  pendingLabel: string;
  /** Closes the dialog without doing anything. Avoid "Cancel": it's ambiguous here. */
  dismissLabel: string;
  title: string;
  description: string;
  action: () => Promise<SessionActionResult>;
};

/**
 * A button that asks before it acts. Shared by leaving and cancelling.
 *
 * On success this never closes the dialog itself. The action refreshes the
 * page, the page stops rendering this button, and the dialog goes with it.
 */
export function ConfirmActionButton({
  label,
  pendingLabel,
  dismissLabel,
  title,
  description,
  action,
}: ConfirmActionButtonProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Runs for every way of opening or closing the dialog, Escape included.
  function handleOpenChange(nextOpen: boolean) {
    if (isPending) return;
    setOpen(nextOpen);
    if (nextOpen) {
      setErrorMessage(null);
    } else if (errorMessage) {
      // A refusal often means the page is out of date. Refresh now rather than
      // when it failed: that could remove this button before they read why.
      router.refresh();
    }
  }

  function handleConfirm() {
    setErrorMessage(null);
    startTransition(async () => {
      let failure: string | null = null;
      try {
        const result = await action();
        if (!result.ok) failure = result.message;
      } catch (error) {
        // The request itself failed, e.g. the student is offline. Uncaught,
        // this would replace the whole page with the error page.
        console.error("Session action request failed:", error);
        failure =
          "We couldn't reach StudyMeet. Check your connection and try again.";
      }
      // Same reason as in JoinPanel: after an await, React has left the
      // transition, and the error would show while the button is still pending.
      startTransition(() => setErrorMessage(failure));
    });
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogTrigger
        render={
          <Button
            size="lg"
            variant="destructive"
            className="mt-2 w-full rounded-lg font-semibold"
          />
        }
      >
        {label}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {errorMessage && (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {errorMessage}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel size="lg" disabled={isPending}>
            {dismissLabel}
          </AlertDialogCancel>
          <AlertDialogAction
            size="lg"
            variant="destructive"
            disabled={isPending}
            onClick={handleConfirm}
          >
            {isPending && <Spinner data-icon="inline-start" />}
            {isPending ? pendingLabel : label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
