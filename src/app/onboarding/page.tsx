import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import OnboardingForm from "./onboarding-form";
import SignOutButton from "@/components/app-shell/sign-out-button";

export default async function Onboarding() {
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

  if (profile) {
    redirect("/feed");
  }
  
  return (
    // w-full: without it, a long email stretches the page past a phone screen.
    <div className="w-full p-8 max-w-2xl mx-auto">
      {/* Onboarding sits outside the (app) shell, so it needs its own way out:
          someone who signed in with the wrong UTM account would otherwise be stuck. */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 className="text-2xl font-bold">Welcome to Onboarding</h1>
        <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
          <span className="truncate" title={user.email}>
            {user.email}
          </span>
          <SignOutButton />
        </div>
      </div>
      <OnboardingForm/>
    </div>
  );
}
