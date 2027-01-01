"use client";

import { cancelSession } from "./actions";
import { ConfirmActionButton } from "./confirm-action-button";

/**
 * Only for a host with nobody else in the session. The database enforces that
 * too (enforce_cancellation_protection), in case someone joins in the meantime.
 */
export function CancelButton({ sessionId }: { sessionId: string }) {
  return (
    <ConfirmActionButton
      label="Cancel session"
      pendingLabel="Cancelling…"
      dismissLabel="Keep session"
      title="Cancel this session?"
      description="Nobody else has joined yet. Classmates won't be able to join it anymore, and you can't undo this."
      action={() => cancelSession(sessionId)}
    />
  );
}
