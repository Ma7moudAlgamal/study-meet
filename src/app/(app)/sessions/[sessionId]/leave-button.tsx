"use client";

import { leaveSession } from "./actions";
import { ConfirmActionButton } from "./confirm-action-button";

type LeaveButtonProps = {
  sessionId: string;
  isHost: boolean;
  isOngoing: boolean;
};

/**
 * For members, and for a host with other people in the session. A host on their
 * own gets CancelButton instead: the last person leaving deletes the session,
 * while cancelling keeps it in their history.
 */
export function LeaveButton({ sessionId, isHost, isOngoing }: LeaveButtonProps) {
  const consequence = isHost
    ? "Whoever joined first after you becomes the host."
    : "You'll give up your spot.";
  const rejoin = isOngoing
    ? "The session has already started, so you won't be able to rejoin."
    : "You can rejoin before it starts if there's still a spot.";

  return (
    <ConfirmActionButton
      label="Leave session"
      pendingLabel="Leaving…"
      dismissLabel="Stay"
      title="Leave this session?"
      description={`${consequence} ${rejoin}`}
      action={() => leaveSession(sessionId)}
    />
  );
}
