import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Calendar03Icon,
  CheckmarkCircle02Icon,
  Clock01Icon,
  Location01Icon,
  SquareLock02Icon,
  Video01Icon,
} from "@hugeicons/core-free-icons";
import { buttonVariants } from "@/components/ui/button";
import { SessionStatusBadge } from "@/components/sessions/session-status-badge";
import { GENDER_PREFRENCES_LABELS } from "@/lib/constants";
import { getSessionBadge } from "@/lib/session-status";
import { formatSessionTime } from "@/lib/session-time";
import { cn } from "@/lib/utils";
import type { SessionCardData } from "@/types";

type SessionCardProps = {
  session: SessionCardData;
  /** The viewer's own link to this session, if any. Shown as a badge. */
  membership?: "Hosting" | "Joined" | null;
};

// Location is free text, so this only picks an icon. Never use it for logic.
const LOOKS_ONLINE = /\b(online|zoom|teams|discord|google meet)\b|https?:\/\//i;

// The host's name is left off on purpose: it's for the session page only
// (PRD §3.3).
export function SessionCard({ session, membership }: SessionCardProps) {
  const status = getSessionBadge(session);
  const { date, time } = formatSessionTime(session.starts_at, session.ends_at);
  const canJoin = status === "Upcoming" && !membership;

  return (
    // `relative` anchors the button's ::after, which covers the whole card.
    <article className="relative flex h-full flex-col rounded-xl border bg-card p-5 text-card-foreground shadow-xs transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <span
          title={session.courses.course_title}
          className="inline-flex h-6 items-center rounded bg-slate-100 px-2 text-xs font-semibold text-slate-600"
        >
          {session.courses.course_code}
        </span>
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
        <Detail
          icon={LOOKS_ONLINE.test(session.location) ? Video01Icon : Location01Icon}
        >
          <span className="line-clamp-2">{session.location}</span>
        </Detail>
      </ul>

      <SpotsBar
        remaining={session.spots_remaining}
        total={session.spots_total}
      />

      {session.note && (
        <p className="mt-4 rounded-md bg-slate-50 px-2.5 py-2">
          {/* The clamp is on an inner element: on the box itself, the cut-off
              third line would show through the bottom padding. */}
          <span className="line-clamp-2 text-xs/4 text-muted-foreground italic wrap-anywhere">
            {session.note}
          </span>
        </p>
      )}

      {(session.utm_booking_included ||
        session.gender_preference !== "open_to_all") && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {session.utm_booking_included && (
            <Tag icon={CheckmarkCircle02Icon} className="bg-green-100 text-green-800">
              Room booked
            </Tag>
          )}
          {session.gender_preference !== "open_to_all" && (
            <Tag
              icon={SquareLock02Icon}
              className={
                session.gender_preference === "women_only"
                  ? "bg-pink-100 text-pink-800"
                  : "bg-indigo-100 text-indigo-800"
              }
            >
              {GENDER_PREFRENCES_LABELS[session.gender_preference]}
            </Tag>
          )}
        </div>
      )}

      {/* mt-auto pushes the button to the bottom, so buttons line up. */}
      <div className="mt-auto pt-4">
        <Link
          href={`/sessions/${session.id}`}
          aria-label={`${canJoin ? "Join Session" : "View Session"}: ${session.title}`}
          className={cn(
            buttonVariants({ variant: canJoin ? "default" : "outline", size: "lg" }),
            "w-full rounded-lg font-semibold after:absolute after:inset-0 after:rounded-xl",
            // Buttons shift 1px while pressed. That transform would shrink the
            // ::after to the button mid-click and lose clicks on the card.
            "active:not-aria-[haspopup]:translate-none",
            !canJoin && "border-primary text-primary hover:text-primary",
          )}
        >
          {canJoin ? "Join Session" : "View Session"}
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

function Tag({
  icon,
  className,
  children,
}: {
  icon: Icon;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded px-2 text-xs font-medium",
        className,
      )}
    >
      <HugeiconsIcon icon={icon} strokeWidth={2} aria-hidden className="size-3.5" />
      {children}
    </span>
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
