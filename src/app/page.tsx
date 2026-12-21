import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

// The root URL has no content of its own: it just sends people where they
// belong. /feed does its own profile check and bounces to /onboarding if the
// user hasn't finished it, so we don't repeat that check here.
export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  redirect(user ? "/feed" : "/sign-in");
}
