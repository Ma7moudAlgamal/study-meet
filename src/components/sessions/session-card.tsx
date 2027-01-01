import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { Calendar03Icon, Clock01Icon } from "@hugeicons/core-free-icons";
import { buttonVariants } from "@/components/ui/button";
import { SessionStatusBadge } from "@/components/sessions/session-status-badge";
import {
  CourseTag,
  GenderTag,
  RoomBookedTag,
} from "@/components/sessions/session-tags";
import { getLocationIcon } from "@/lib/session-location";
import { getSessionBadge, hasSessionEnded } from "@/lib/session-status";
import { formatSessionTime } from "@/lib/session-time";
import { cn } from "@/lib/utils";
import type { SessionCardData } from "@/types";

type SessionCardProps = {
  session: SessionCardData;
  /** Shown as a badge on My Sessions. The feed only has sessions they're not in. */
  membership?: "Hosting" | "Joined" | null;
};

// The host's name is left off on purpose: it's for the session page only
// (PRD §3.3).
export function SessionCard({ session, membership }: SessionCardProps) {
  const status = getSessionBadge(session);
  const { date, time } = formatSessionTime(session.starts_at, session.ends_at);
  // A note can be nothing but spaces, which would show as an empty box.
  const note = session.note?.trim();
  const canJoin = status === "Upcoming" && !membership;

  return (
    // `relative` anchors the button's ::after, which covers the whole card.
    <article className="relative flex h-full flex-col rounded-xl border bg-card p-5 text-card-foreground shadow-xs transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <CourseTag
          code={session.courses.course_code}
          title={session.courses.course_title}
        />
        <div className="flex flex-wrap justify-end gap-1.5">
          {membership && (
            <span className="inline-flex h-6 items-center rounded-full bg-primary px-2.5 text-xs font-medium text-primary-foreground">
              {membership}
            </span>
          )}
          <SessionStatusBadge status={status} />
        </div>
      </div>

      {/* Two lines tall once cards sit side by side, so details line up. */}
      <h2 className="mt-3.5 line-clamp-2 sm:min-h-12 leading-6 wrap-anywhere">
        {session.title}
      </h2>

      <ul className="mt-3 space-y-1.5 text-[13px] text-muted-foreground">
        <Detail icon={Calendar03Icon}>{date}</Detail>
        <Detail icon={Clock01Icon}>{time}</Detail>
        <Detail icon={getLocationIcon(session.location)}>
          <span className="line-clamp-2">{session.location}</span>
        </Detail>
      </ul>

      {/* Open spots mean nothing once a session is over. */}
      {!hasSessionEnded(session) && (
        <SpotsBar
          remaining={session.spots_remaining}
          total={session.spots_total}
        />
      )}

      {note && (
        <p className="mt-4 rounded-md bg-slate-50 px-2.5 py-2">
          {/* The clamp is on an inner element: on the box itself, the cut-off
              third line would show through the bottom padding. */}
          <span className="line-clamp-2 text-xs/4 text-muted-foreground italic wrap-anywhere">
            {note}
          </span>
        </p>
      )}

      {(session.utm_booking_included ||
        session.gender_preference !== "open_to_all") && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {session.utm_booking_included && <RoomBookedTag />}
          {session.gender_preference !== "open_to_all" && (
            <GenderTag preference={session.gender_preference} />
          )}
        </div>
      )}

      {/* mt-auto pushes the button to the bottom, so buttons line up. */}
      <div className="mt-auto pt-4">
        <Link
          href={`/sessions/${session.id}`}
          aria-label={`View Session: ${session.title}`}
          className={cn(
            buttonVariants({ variant: canJoin ? "default" : "outline", size: "lg" }),
            "w-full rounded-lg font-semibold after:absolute after:inset-0 after:rounded-xl",
            // Buttons shift 1px while pressed. That transform would shrink the
            // ::after to the button mid-click and lose clicks on the card.
            "active:not-aria-[haspopup]:translate-none",
            !canJoin && "border-primary text-primary hover:text-primary",
          )}
        >
          View Session
        </Link>
      </div>
    </article>
  );
}

type Icon = typeof Calendar03Icon;

function Detail({ icon, children }: { icon: Icon; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <HugeiconsIcon
        icon={icon}
        strokeWidth={1.75}
        aria-hidden
        className="mt-0.5 size-4 shrink-0"
      />
      <span className="min-w-0 wrap-anywhere">{children}</span>
    </li>
  );
}

function SpotsBar({ remaining, total }: { remaining: number; total: number }) {
  const almostFull = remaining <= 1;
  return (
    <div className="mt-4 text-xs">
      <div className="flex justify-between gap-2">
        <span className="text-muted-foreground">Spots remaining</span>
        <span className={cn("font-semibold", almostFull && "text-amber-700")}>
          {remaining} / {total} spots left
        </span>
      </div>
      {/* Decorative: the text above already says the same thing. The bar fills
          up as spots are taken. */}
      <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
        <div
          className={cn(
            "h-full rounded-full",
            almostFull ? "bg-[#ce7c2e]" : "bg-primary",
          )}
          style={{ width: `${((total - remaining) / total) * 100}%` }}
        />
      </div>
    </div>
  );
}
