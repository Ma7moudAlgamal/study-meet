import { HugeiconsIcon } from "@hugeicons/react";
import { Calendar03Icon, Clock01Icon } from "@hugeicons/core-free-icons";
import {
  CourseTag,
  GenderTag,
  RoomBookedTag,
} from "@/components/sessions/session-tags";
import { SessionStatusBadge } from "@/components/sessions/session-status-badge";
import { getLocationIcon, getLocationUrl } from "@/lib/session-location";
import type { SessionBadge } from "@/lib/session-status";
import { formatSessionTime } from "@/lib/session-time";
import type { SessionBooking, SessionDetailsData } from "@/types";

type SessionDetailsProps = {
  session: SessionDetailsData;
  status: SessionBadge;
  hostName: string;
  /** Null if there's no booking, or the viewer isn't a member. */
  booking: SessionBooking | null;
};

// Everything about the session itself. Actions (join, leave, cancel) go in the
// page's side panel.
export function SessionDetails({
  session,
  status,
  hostName,
  booking,
}: SessionDetailsProps) {
  const { date, time } = formatSessionTime(session.starts_at, session.ends_at);
  const locationUrl = getLocationUrl(session.location);
  // A note can be nothing but spaces, which would show as an empty section.
  const note = session.note?.trim();

  return (
    <article className="rounded-xl border bg-card p-5 text-card-foreground shadow-xs sm:p-7">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          <CourseTag
            code={session.courses.course_code}
            title={session.courses.course_title}
          />
          <GenderTag preference={session.gender_preference} />
        </div>
        <SessionStatusBadge status={status} />
      </div>

      <h1 className="mt-4 text-2xl tracking-tight wrap-anywhere sm:text-[26px]">
        {session.title}
      </h1>
      <p className="mt-1.5 text-sm text-muted-foreground">
        {session.courses.course_title}
      </p>

      <dl className="mt-6 grid gap-4 border-t pt-5 sm:grid-cols-3 sm:gap-6">
        <Fact icon={Calendar03Icon} label="Date">
          {date}
        </Fact>
        <Fact icon={Clock01Icon} label="Time">
          {time}
        </Fact>
        <Fact icon={getLocationIcon(session.location)} label="Location">
          {locationUrl ? (
            <a
              href={locationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="break-all text-primary underline underline-offset-4 hover:no-underline"
            >
              {session.location}
            </a>
          ) : (
            session.location
          )}
        </Fact>
      </dl>

      {(note || session.utm_booking_included) && (
        <section className="mt-6 border-t pt-5">
          <h2 className="font-medium">About this session</h2>
          {note && (
            // pre-line keeps the line breaks the host typed.
            <p className="mt-2 text-sm whitespace-pre-line text-muted-foreground wrap-anywhere">
              {note}
            </p>
          )}
          {session.utm_booking_included && (
            <div className="mt-4 rounded-lg bg-slate-50 p-4">
              <RoomBookedTag />
              <dl className="mt-3 grid gap-3 sm:grid-cols-3 sm:gap-6">
                <Fact label="Building">{session.booking_building}</Fact>
                {booking && (
                  <>
                    <Fact label="Room">{booking.booking_room}</Fact>
                    <Fact label="Booked under">{booking.booking_name}</Fact>
                  </>
                )}
              </dl>
              {!booking && (
                <p className="mt-3 text-xs text-muted-foreground">
                  Only members can see the room and booking name.
                </p>
              )}
            </div>
          )}
        </section>
      )}

      <div className="mt-6 flex items-center gap-3 border-t pt-5">
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-semibold text-indigo-800"
        >
          {getInitials(hostName)}
        </span>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Hosted by</p>
          <p className="text-sm font-semibold wrap-anywhere">{hostName}</p>
        </div>
      </div>
    </article>
  );
}

function Fact({
  icon,
  label,
  children,
}: {
  icon?: typeof Calendar03Icon;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2.5">
      {icon && (
        <HugeiconsIcon
          icon={icon}
          strokeWidth={1.75}
          aria-hidden
          className="mt-0.5 size-4.5 shrink-0 text-primary"
        />
      )}
      <div className="min-w-0">
        <dt className="text-xs text-muted-foreground">{label}</dt>
        <dd className="mt-0.5 text-sm wrap-anywhere">{children}</dd>
      </div>
    </div>
  );
}

/** "Bob Male" -> "BM". Middle names are skipped. */
function getInitials(fullName: string): string {
  const words = fullName.trim().split(/\s+/);
  const last = words.length > 1 ? words[words.length - 1] : "";
  return (words[0].charAt(0) + last.charAt(0)).toUpperCase();
}
