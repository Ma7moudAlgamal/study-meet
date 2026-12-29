import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Redirects use paths, not new URL(path, request.url): Next's dev server always
// reports the host in request.url as localhost, which would send someone signing
// in on bob.localhost to the wrong host, without their cookies.
export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");

  if (!code) {
    redirect("/sign-in?error=missing_code");
  }

  // Create the Supabase server client
  const supabase = await createClient();

  // Exchange code for a real user session
  const {error } = await supabase.auth.exchangeCodeForSession(code);

  // Handle failure to exchange code for session
  if (error) {
    redirect("/sign-in?error=authentication_failed");
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    redirect("/sign-in?error=user_not_found");
  }

  const { data: profile, error: profileError } = await supabase
    .from("users")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

    if (profileError) {
    redirect("/sign-in?error=profile_fetch_failed");
  }


  redirect(!profile ? "/onboarding" : "/feed");
}
