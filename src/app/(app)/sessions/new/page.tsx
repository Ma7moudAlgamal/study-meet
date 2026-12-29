import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import CreateSessionForm from "./create-session-form";
import { buttonVariants } from "@/components/ui/button";
import { StatusPanel } from "@/components/status/status-panel";
import { getHostGenderOptions } from "@/lib/constants";

export default async function CreateSessionPage() {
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
    .select("id, gender")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error("Failed to fetch profile data");
  }

  if (!profile) {
    redirect("/onboarding");
  }

  const { data: courses, error: coursesError } = await supabase
    .from("user_courses")
    .select(`courses(id, course_code, course_title)`)
    .eq("user_id", user.id);

  if (coursesError) {
    throw new Error(
      "Failed to fetch courses data, error: " + coursesError.message,
    );
  }

  const userCourses = courses.flatMap((userCourse) => userCourse.courses ?? []);

  const { data: sessionSettings, error: sessionSettingsError } = await supabase
    .from("app_settings")
    .select(
      "n_session_length_cap, n_session_booking_window_months, n_session_total_stops_cap, n_host_cap",
    )
    .eq("id", 1)
    .single();

  if (sessionSettingsError) {
    throw new Error(
      "Failed to fetch session settings: " + sessionSettingsError.message,
    );
  }

  // Same definition of "active" as enforce_host_cap_limit() in the database,
  // so this page and the trigger agree on when the cap is reached.
  const { count: sessionCount, error: sessionCountError } = await supabase
    .from("study_sessions")
    .select("id", { count: "exact", head: true })
    .eq("host_id", user.id)
    .in("status", ["upcoming", "full", "ongoing"]);

  if (sessionCountError || sessionCount === null) {
    throw new Error(
      "Failed to fetch session count: " + sessionCountError?.message,
    );
  }

  const hostCap = sessionSettings.n_host_cap;
  if (sessionCount >= hostCap) {
    return (
      <StatusPanel
        title="You've reached your session limit"
        description={`You can host up to ${hostCap} ${hostCap === 1 ? "session" : "sessions"} at a time. You can create a new one once one of your current sessions has ended.`}
      >
        <Link href="/feed" className={buttonVariants()}>
          Back to feed
        </Link>
      </StatusPanel>
    );
  }

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-6 sm:py-10">
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">
        Create Session
      </h1>
      <CreateSessionForm
        courses={userCourses}
        genderOptions={getHostGenderOptions(profile.gender)}
        session_length_cap={sessionSettings.n_session_length_cap}
        session_booking_window_months={
          sessionSettings.n_session_booking_window_months
        }
        session_spots_total_cap={sessionSettings.n_session_total_stops_cap}
      />
    </div>
  );
}
