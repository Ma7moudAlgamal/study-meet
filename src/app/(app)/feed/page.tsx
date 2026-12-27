import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { StatusPanel } from "@/components/status/status-panel";
import { getSessionBadge } from "@/lib/session-status";
import type { FeedSession } from "@/types";

export default async function Feed() {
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
    .select(
      `id, title, host_id, status, courses(course_code, course_title), starts_at, ends_at, location, utm_booking_included, spots_remaining, spots_total, gender_preference, note`,
    )
    .eq("status", "upcoming")
    .gt("starts_at", new Date().toISOString())
    .order("starts_at", { ascending: true })
    .limit(50);

  if (sessionsError || sessions === null) {
    throw new Error("Failed to fetch sessions data " + sessionsError?.message);
  }

  if (sessions.length === 0) {
    return (
      <StatusPanel
        title="No upcoming sessions for your courses"
        description="Be the first: create one and classmates in that course will see it here."
      >
        <Link href="/sessions/new" className={buttonVariants()}>
          Create a session
        </Link>
      </StatusPanel>
    );
  }

  return (
    <div className="flex flex-col flex-1 items-center justify-center py-2">
      <h1 className="text-2xl font-bold">Feed</h1>
      <ul className="mt-4 space-y-2">
        {sessions.map((session: FeedSession) => (
          <li key={session.id} className="border p-4 rounded-md shadow-sm">
            <h2 className="text-lg font-semibold">{session.title}</h2>
            <p>
              {session.courses.course_code} · {getSessionBadge(session)}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
