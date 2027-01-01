import type { SessionStatus } from "@/types";

export type SessionBadge =
  | "Upcoming"
  | "Full"
  | "Ongoing"
  | "Completed"
  | "Cancelled";

type SessionTiming = {
  status: SessionStatus;
  starts_at: string;
  ends_at: string;
};

/**
 * The status to show for a session right now.
 *
 * Don't show `status` directly: pg_cron updates it every 15 minutes, so a
 * session that just started can still say "upcoming". The clock decides, except
 * for the two states it can't know about: cancelled and full.
 *
 * `now` is a parameter so this can be tested without waiting for real time.
 */
export function getSessionBadge(
  session: SessionTiming,
  now: Date = new Date(),
): SessionBadge {
  if (session.status === "cancelled") return "Cancelled";
  if (session.status === "completed" || new Date(session.ends_at) <= now) {
    return "Completed";
  }
  if (session.status === "ongoing" || new Date(session.starts_at) <= now) {
    return "Ongoing";
  }
  return session.status === "full" ? "Full" : "Upcoming";
}

/** True once a session is over, whether it finished or was cancelled. */
export function hasSessionEnded(
  session: SessionTiming,
  now: Date = new Date(),
): boolean {
  const status = getSessionBadge(session, now);
  return status === "Completed" || status === "Cancelled";
}
