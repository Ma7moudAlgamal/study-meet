import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { StatusPanel } from "@/components/status/status-panel";
import { SessionCard } from "@/components/sessions/session-card";
import { CourseFilter } from "./course-filter";

const FEED_LIMIT = 50;

export default async function Feed({ searchParams }: PageProps<"/feed">) {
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

  const { data: courseRows, error: coursesError } = await supabase
    .from("user_courses")
    .select("courses(id, course_code, course_title)")
    .eq("user_id", user.id);

  if (coursesError) {
    throw new Error("Failed to fetch courses data " + coursesError.message);
  }

  const userCourses = courseRows
    .map((row) => row.courses)
    .sort((a, b) => a.course_code.localeCompare(b.course_code));

  // The URL can hold anything, so only accept one of the student's own
  // courses. Anything else shows the unfiltered feed.
  const { course: courseParam } = await searchParams;
  const selectedCourse = userCourses.find((c) => c.course_code === courseParam);

  let sessionsQuery = supabase
    .from("study_sessions")
    .select(
      `id, title, host_id, status, courses(course_code, course_title), session_members(user_id), starts_at, ends_at, location, utm_booking_included, spots_remaining, spots_total, gender_preference, note`,
    )
    // Filters the embedded rows, not the sessions: each session comes back with
    // the viewer's own membership row, or an empty list if they haven't joined.
    .eq("session_members.user_id", user.id)
    .eq("status", "upcoming")
    .gt("starts_at", new Date().toISOString())
    .order("starts_at", { ascending: true })
    .limit(FEED_LIMIT);

  if (selectedCourse) {
    sessionsQuery = sessionsQuery.eq("course_id", selectedCourse.id);
  }

  const { data: sessions, error: sessionsError } = await sessionsQuery;

  if (sessionsError || sessions === null) {
    throw new Error("Failed to fetch sessions data " + sessionsError?.message);
  }

  // A full page probably means more exist, so don't claim an exact number.
  const countLabel =
    sessions.length === FEED_LIMIT
      ? `${FEED_LIMIT}+ sessions`
      : `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"}`;

  return (
    <div className="flex flex-1 flex-col bg-slate-50">
      <div className="border-b bg-background">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-5">
          <CourseFilter
            courses={userCourses}
            selected={selectedCourse?.course_code ?? null}
          />
          <p role="status" className="text-[13px] whitespace-nowrap text-muted-foreground">
            {countLabel}
          </p>
        </div>
      </div>

      {sessions.length === 0 ? (
        <StatusPanel
          title={
            selectedCourse
              ? `No upcoming sessions for ${selectedCourse.course_code}`
              : "No upcoming sessions for your courses"
          }
          description="Be the first: create one and classmates in that course will see it here."
        >
          <Link href="/sessions/new" className={buttonVariants()}>
            Create a session
          </Link>
          {selectedCourse && (
            <Link href="/feed" className={buttonVariants({ variant: "outline" })}>
              Show all my courses
            </Link>
          )}
        </StatusPanel>
      ) : (
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-5 sm:py-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <div>
              <p className="text-xs font-semibold tracking-widest text-primary uppercase">
                UTM Study Community
              </p>
              <h1 className="mt-1 text-2xl tracking-tight sm:text-[26px]">
                Find your next study session
              </h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Small groups, shared goals, better study days.
            </p>
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sessions.map((session) => (
              <li key={session.id}>
                <SessionCard
                  session={session}
                  // The host is also a member, so check hosting first.
                  membership={
                    session.host_id === user.id
                      ? "Hosting"
                      : session.session_members.length > 0
                        ? "Joined"
                        : null
                  }
                />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
