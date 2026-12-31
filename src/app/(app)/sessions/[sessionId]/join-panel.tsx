"use client";

import { useOptimistic, useState, useTransition } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import type { SessionBadge } from "@/lib/session-status";
import type { SessionRelationship } from "@/types";
import { joinSession } from "./actions";

/**
 * Why this student can't join, or null if they can. Convenience only:
 * join_session() checks all of this again in the database.
 *
 * The order matters. An ended session says so even to its host, but a member
 * of a running one should read "You've joined", not "already started".
 */
export function getJoinBlocker(
  status: SessionBadge,
  relationship: SessionRelationship,
): string | null {
  if (status === "Cancelled") return "Session cancelled";
  if (status === "Completed") return "Session ended";
  if (relationship === "host") return "You're hosting this session";
  if (relationship === "member") return "You've joined this session";
  if (status === "Ongoing") return "Session already started";
  if (status === "Full") return "Session full";
  return null;
}

type JoinPanelProps = {
  sessionId: string;
  status: SessionBadge;
  relationship: SessionRelationship;
  /** How many people are in the session, host included. */
  joinedCount: number;
  spotsTotal: number;
};

/**
 * The people count and the join button. They share a component because clicking
 * the button changes the count before the server answers.
 */
export function JoinPanel({
  sessionId,
  status,
  relationship,
  joinedCount,
  spotsTotal,
}: JoinPanelProps) {
  const blocker = getJoinBlocker(status, relationship);
  const isJoined =
    relationship === "member" &&
    status !== "Cancelled" &&
    status !== "Completed";
  const [isPending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Shows joinedCount, except while a join is pending. When it ends, React goes
  // back to the real joinedCount by itself, so a failed join needs no undo.
  const [shownCount, setShownCount] = useOptimistic(joinedCount);

  function handleJoin() {
    setErrorMessage(null);
    // isPending stays true until the refreshed page is ready, so the button
    // goes straight from "Joining…" to "You've joined this session".
    startTransition(async () => {
      setShownCount(joinedCount + 1);
      let failure: string | null = null;
      try {
        const result = await joinSession(sessionId);
        if (!result.ok) failure = result.message;
      } catch (error) {
        // The request itself failed, e.g. the student is offline. Uncaught,
        // this would replace the whole page with the error page.
        console.error("Join request failed:", error);
        failure =
          "We couldn't reach StudyMeet. Check your connection and try again.";
      }
      // React drops out of the transition after an await. Without this second
      // startTransition, the error would show while the button still says
      // "Joining…" and the count is still raised.
      startTransition(() => setErrorMessage(failure));
    });
  }

  return (
    <>
      <p className="mb-4">
        <span className="block text-xl font-semibold">
          {shownCount} / {spotsTotal}
        </span>
        <span className="text-xs text-muted-foreground">people joined</span>
      </p>
      {blocker ? (
        // Full opacity: this text tells the student where they stand, so it
        // has to be easier to read than a normal disabled button.
        <Button
          size="lg"
          variant="secondary"
          disabled
          className="w-full rounded-lg font-semibold disabled:opacity-100"
        >
          {isJoined && (
            <HugeiconsIcon
              icon={Tick02Icon}
              strokeWidth={2}
              aria-hidden
              data-icon="inline-start"
            />
          )}
          {blocker}
        </Button>
      ) : (
        <Button
          size="lg"
          variant={isPending ? "secondary" : "default"}
          disabled={isPending}
          className="w-full rounded-lg font-semibold"
          onClick={handleJoin}
        >
          {isPending && <Spinner data-icon="inline-start" />}
          {isPending ? "Joining…" : "Join Session"}
        </Button>
      )}
      {errorMessage && (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {errorMessage}
        </p>
      )}
    </>
  );
}
