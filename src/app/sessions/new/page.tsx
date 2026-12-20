import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import CreateSessionForm from "./create-session-form";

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
    .select("id")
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
    throw new Error("Failed to fetch courses data, error: " + coursesError.message);
  }

  const userCourses = courses.flatMap(
    (userCourse) => userCourse.courses ?? [],
  );

  const { data: sessionSettings, error: sessionSettingsError } = await supabase
    .from("app_settings")
    .select("n_session_length_cap, n_session_booking_window_months, n_session_total_stops_cap")
    .eq("id", 1)
    .single();

  if (sessionSettingsError) {
    throw new Error(
      "Failed to fetch session settings: " + sessionSettingsError.message,
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen py-2">
      <h1 className="text-2xl font-bold">Create Session</h1>
      <CreateSessionForm
        courses={userCourses}
        session_length_cap={sessionSettings.n_session_length_cap}
        session_booking_window_months={
          sessionSettings.n_session_booking_window_months
        }
        session_spots_total_cap={sessionSettings.n_session_total_stops_cap}
      />
    </div>
  );
}
