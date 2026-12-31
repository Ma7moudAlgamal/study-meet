import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FeedbackForm } from "./feedback-form";

export const metadata: Metadata = { title: "Send feedback" };

export default async function FeedbackPage() {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/sign-in");
  }

  // feedback.user_id points at users, and that row only exists once onboarding
  // is done. Without this check, sending would fail for a reason we can't show.
  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    throw new Error("Failed to fetch profile data: " + profileError.message);
  }

  if (!profile) {
    redirect("/onboarding");
  }

  return (
    <div className="mx-auto w-full max-w-xl px-4 py-6 sm:py-10">
      <h1 className="text-2xl font-semibold tracking-tight">
        Send feedback
      </h1>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">
        Tell us what went wrong, or what would make StudyMeet better. We can see
        which account a message came from. Other students can&apos;t see that you
        sent it.
      </p>
      <FeedbackForm />
    </div>
  );
}
