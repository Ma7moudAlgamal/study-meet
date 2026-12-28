import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import { getSessionBadge } from "@/lib/session-status";
import type { SessionRelationship } from "@/types";
import { JoinButton } from "./join-button";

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
      `id, title, host_id, status, courses(course_code, course_title), session_members(user_id), starts_at, ends_at, location, utm_booking_included, booking_name, booking_building, booking_room, spots_remaining, spots_total, gender_preference, note`,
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

  const isHost = session.host_id === user.id;
  const isMember = session.session_members.length > 0;
  const relationship: SessionRelationship = isHost ? "host" : isMember ? "member" : "none";

  return (
    // Rough on purpose: the real layout is G1.
    <div className="p-4">
      <h1>{session.title}</h1>
      <p>{session.courses.course_code}</p>
      <p>Host: {hostName}</p>
      <p>Relationship: {relationship}</p>
      <JoinButton
        status={getSessionBadge(session)}
        relationship={relationship}
      />
    </div>
  );
}
