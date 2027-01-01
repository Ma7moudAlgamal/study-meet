import Link from "next/link";
import { redirect } from "next/navigation";
import { RefreshOnFocus } from "@/components/refresh-on-focus";
import { SessionCard } from "@/components/sessions/session-card";
import { StatusPanel } from "@/components/status/status-panel";
import { buttonVariants } from "@/components/ui/button";
import { hasSessionEnded } from "@/lib/session-status";
import { createClient } from "@/lib/supabase/server";

const MY_SESSIONS_LIMIT = 50;

export default async function MySessions() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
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

  const { data: sessions, error: sessionsError } = await supabase
    .from("study_sessions")
    // !inner drops sessions with no matching membership row, leaving only the
    // viewer's own. Hosts have a row too, so this covers hosted sessions.
    .select(
      `id, title, host_id, status, courses(course_code, course_title), session_members!inner(user_id), starts_at, ends_at, location, utm_booking_included, spots_remaining, spots_total, gender_preference, note`,
    )
    .eq("session_members.user_id", user.id)
    // Latest first, so the limit only ever cuts off the oldest history.
    .order("starts_at", { ascending: false })
    .limit(MY_SESSIONS_LIMIT);

  if (sessionsError) {
    throw new Error("Failed to fetch sessions data " + sessionsError.message);
  }

  // One list, but in a useful order: what's next comes first, soonest at the
  // top, then ended and cancelled sessions, most recent first.
  const active = sessions.filter((session) => !hasSessionEnded(session)).reverse();
  const ended = sessions.filter((session) => hasSessionEnded(session));
  const ordered = [...active, ...ended];

  return (
    <div className="flex flex-1 flex-col bg-slate-50">
      <RefreshOnFocus />
      {ordered.length === 0 ? (
        <StatusPanel
          title="You're not in any sessions yet"
          description="Sessions you join or create will show up here."
        >
          <Link href="/feed" className={buttonVariants()}>
            Browse sessions
          </Link>
          <Link
            href="/sessions/new"
            className={buttonVariants({ variant: "outline" })}
          >
            Create a session
          </Link>
        </StatusPanel>
      ) : (
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-5 sm:py-8">
          <h1 className="mb-6 text-2xl tracking-tight sm:text-[26px]">
            My Sessions
          </h1>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ordered.map((session) => (
              <li key={session.id}>
                <SessionCard
                  session={session}
                  membership={session.host_id === user.id ? "Hosting" : "Joined"}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
