import { createClient } from "@/lib/supabase/server";
import { AccountMenuButton } from "./account-menu-button";

// Reads the student's name for the avatar. It must stay inside a <Suspense>
// (see AppHeader): the header sits in the layout, and waiting for data there
// would delay every page and hide loading.tsx.
export async function AccountMenu() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Each page does its own auth check and redirect, so just show nothing.
  if (!user) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("first_name, last_name")
    .eq("id", user.id)
    .maybeSingle();

  // If the name can't be loaded, fall back to the email rather than failing:
  // this menu is the only way to sign out.
  const name = profile
    ? `${profile.first_name} ${profile.last_name}`.trim()
    : "";
  const initials = profile
    ? `${profile.first_name.trim().charAt(0)}${profile.last_name.trim().charAt(0)}`
    : "";

  return (
    <AccountMenuButton
      initials={(initials || user.email?.charAt(0) || "?").toUpperCase()}
      name={name}
      email={user.email ?? ""}
    />
  );
}
