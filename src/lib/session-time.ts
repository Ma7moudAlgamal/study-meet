import { formatInTimeZone } from "date-fns-tz";

const TIME_ZONE = "America/Toronto";

/**
 * The day and hours of a session, always in Toronto time:
 * { date: "Fri, Jan 8", time: "2:00 PM – 4:00 PM" }.
 *
 * The zone is explicit because this runs on the server, and Vercel's servers
 * are on UTC: plain date-fns format() would look right locally and be hours
 * off in production.
 */
export function formatSessionTime(
  startsAt: string,
  endsAt: string,
): { date: string; time: string } {
  const day = (iso: string) => formatInTimeZone(iso, TIME_ZONE, "EEE, MMM d");
  const time = (iso: string) => formatInTimeZone(iso, TIME_ZONE, "h:mm a");

  // The form can't create a session that crosses midnight, but the database
  // allows one, so name the end day when it differs.
  const endDay = day(endsAt) === day(startsAt) ? "" : `${day(endsAt)}, `;
  return {
    date: day(startsAt),
    time: `${time(startsAt)} – ${endDay}${time(endsAt)}`,
  };
}

/** A single moment in Toronto time: "January 8, 2027 at 2:00 PM". */
export function formatDateTime(iso: string): string {
  return formatInTimeZone(iso, TIME_ZONE, "MMMM d, yyyy 'at' h:mm a");
}
