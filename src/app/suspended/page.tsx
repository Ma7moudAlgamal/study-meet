import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { FeedbackForm } from "@/app/(app)/feedback/feedback-form";
import SignOutButton from "@/components/app-shell/sign-out-button";
import { formatDateTime } from "@/lib/session-time";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Account suspended" };

// The only page a suspended student can use once the proxy guard (K1) exists.
// It sits outside the (app) shell because every link in that header would only
// lead back here.
export default async function SuspendedPage() {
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
    .select("is_suspended, suspended_until")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error("Failed to fetch profile data: " + profileError.message);
  }

  if (!profile) {
    redirect("/onboarding");
  }

  // Goes by is_suspended alone, like the database policies. The guard has to use
  // the same rule: if it sent someone here whom this page sends to /feed, they
  // would be redirected in a loop.
  if (!profile.is_suspended) {
    redirect("/feed");
  }

  // Students can read their own suspensions. Only ask for the reason: the row
  // also says which admin issued it.
  const { data: suspension, error: suspensionError } = await supabase
    .from("suspensions")
    .select("reason")
    .eq("user_id", user.id)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // The reason is the least important part of this page, so show the rest.
  if (suspensionError) {
    console.error("Failed to fetch suspension reason", suspensionError);
  }

  const until = profile.suspended_until;
  // The end date has passed but is_suspended hasn't been cleared yet.
  const isOver = until !== null && new Date(until) <= new Date();

  let title = "Your account is suspended";
  if (until === null) title = "Your account is permanently banned";
  else if (isOver) title = "Your suspension has ended";

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 sm:py-14">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-muted-foreground">
        <span className="min-w-0 truncate" title={user.email}>
          {user.email}
        </span>
        <SignOutButton />
      </div>

      <h1 className="mt-8 text-2xl font-semibold tracking-tight">
        {title}
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {isOver
          ? "You should have access again soon."
          : "You can't see, join or create sessions, and you've been removed from the ones you were in."}
      </p>

      <dl className="mt-6 space-y-4 rounded-xl border p-5 text-sm">
        {suspension && (
          <div>
            <dt className="text-xs text-muted-foreground">Reason</dt>
            <dd className="mt-0.5 whitespace-pre-line wrap-anywhere">
              {suspension.reason}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-xs text-muted-foreground">
            {isOver ? "Ended" : "Ends"}
          </dt>
          <dd className="mt-0.5">
            {until ? formatDateTime(until) : "Never. This ban has no end date."}
          </dd>
        </div>
      </dl>

      <h2 className="mt-10 text-lg font-semibold tracking-tight">
        {isOver ? "Still locked out?" : "Think this is a mistake?"}
      </h2>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">
        {isOver
          ? "If you still see this page in an hour, tell us here."
          : "Tell us why. We can see which account the message came from, and other students can't see that you sent it."}
      </p>
      <FeedbackForm />
    </main>
  );
}
