import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft02Icon } from "@hugeicons/core-free-icons";
import { RefreshOnFocus } from "@/components/refresh-on-focus";
import { getSessionBadge, hasSessionEnded } from "@/lib/session-status";
import type { SessionBooking, SessionRelationship } from "@/types";
import { JoinPanel } from "./join-panel";
import { SessionDetails } from "./session-details";
import AccessDenied from "./access-denied";
import { CancelButton } from "./cancel-button";
import { LeaveButton } from "./leave-button";

export default async function SessionPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const supabase = await createClient();

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/sign-in");
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error("Failed to fetch profile data");
  }

  if (!profile) {
    redirect("/onboarding");
  }

  const { sessionId } = await params;

  const { data: session, error: sessionError } = await supabase
    .from("study_sessions")
    .select(
      `id, title, host_id, status, courses(course_code, course_title), session_members(user_id), starts_at, ends_at, location, utm_booking_included, booking_building, spots_remaining, spots_total, gender_preference, note`,
    )
    .eq("id", sessionId)
    .eq("session_members.user_id", user.id)
    .maybeSingle();

  if (sessionError?.code === "22P02") {
    notFound();
  }

  if (sessionError) {
    throw new Error("Failed to fetch session data " + sessionError.message);
  }

  if (!session) {
    const {data: sessionExists, error: sessionExistsError} = await supabase.rpc("session_exists", {p_session_id: sessionId});
    if (sessionExistsError) {
      throw new Error("Failed to check if session exists " + sessionExistsError.message);
    }
    if (sessionExists) {
      return <AccessDenied />;
    }
    notFound();
  }

  // Students can't read each other's rows in users, so the name comes from a
  // database function that returns only their full name (see the migration).
  const { data: hostName, error: hostNameError } = await supabase.rpc(
    "get_session_host_name",
    { p_session_id: session.id },
  );

  if (hostNameError) {
    throw new Error("Failed to fetch host name " + hostNameError.message);
  }

  // The generated type says string, but it's null if the session was deleted
  // between the two queries.
  if (hostName === null) {
    notFound();
  }

  const isHost = session.host_id === user.id;
  const isMember = session.session_members.length > 0;
  const relationship: SessionRelationship = isHost ? "host" : isMember ? "member" : "none";

  // Only members may see the room and booking name. The database enforces that;
  // checking here just skips a call that would return nothing.
  let booking: SessionBooking | null = null;
  if (session.utm_booking_included && relationship !== "none") {
    const { data, error: bookingError } = await supabase
      .rpc("get_session_booking", { p_session_id: session.id })
      .maybeSingle();

    if (bookingError) {
      throw new Error("Failed to fetch booking details " + bookingError.message);
    }
    booking = data;
  }

  const status = getSessionBadge(session);
  // The host takes one of the spots, so this counts them too.
  const joinedCount = session.spots_total - session.spots_remaining;

  // Once a session has ended, nobody can leave it: that would erase it from their
  // history.
  const isActive = !hasSessionEnded(session);
  const canCancel = isActive && isHost && joinedCount <= 1;
  const canLeave = isActive && relationship !== "none" && !canCancel;

  return (
    <div className="flex-1 bg-slate-50">
      <RefreshOnFocus />
      <div className="mx-auto w-full max-w-7xl px-4 py-5 sm:px-5 sm:py-6">
        <Link
          // The feed leaves out sessions they're in, so go back to the page
          // that lists this one.
          href={relationship === "none" ? "/feed" : "/sessions/mine"}
          // The padding is there for thumbs; the negative margin cancels it out.
          className="-my-3 inline-flex items-center gap-1.5 rounded-sm py-3 text-[13px] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <HugeiconsIcon icon={ArrowLeft02Icon} strokeWidth={2} aria-hidden className="size-4" />
          {relationship === "none" ? "Back to sessions" : "Back to My Sessions"}
        </Link>

        <div className="mt-4 grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
          <SessionDetails
            session={session}
            status={status}
            hostName={hostName}
            booking={booking}
          />

          {/* What this viewer can do. */}
          <aside
            aria-label="Your spot"
            className="rounded-xl border bg-card p-5 text-card-foreground shadow-xs"
          >
            <JoinPanel
              sessionId={session.id}
              status={status}
              relationship={relationship}
              joinedCount={joinedCount}
              spotsTotal={session.spots_total}
            />
            {canCancel && <CancelButton sessionId={session.id} />}
            {canLeave && (
              <LeaveButton
                sessionId={session.id}
                isHost={isHost}
                isOngoing={status === "Ongoing"}
              />
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
