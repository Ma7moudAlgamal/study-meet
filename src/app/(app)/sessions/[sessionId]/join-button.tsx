import { Button } from "@/components/ui/button";
import type { SessionBadge } from "@/lib/session-status";
import type { SessionRelationship } from "@/types";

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

type JoinButtonProps = {
  status: SessionBadge;
  relationship: SessionRelationship;
};

export function JoinButton({ status, relationship }: JoinButtonProps) {
  const blocker = getJoinBlocker(status, relationship);

  return (
    // TODO(H2): does nothing yet when enabled. Joining is H1/H2.
    <Button
      size="lg"
      disabled={blocker !== null}
      className="w-full rounded-lg font-semibold"
    >
      {blocker ?? "Join Session"}
    </Button>
  );
}
