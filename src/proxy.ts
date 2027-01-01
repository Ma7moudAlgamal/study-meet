import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/database.types";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  function redirectWithCookies(destination: URL) {
    const redirectResponse = NextResponse.redirect(destination);
    response.cookies.getAll().forEach((cookie) => {
      redirectResponse.cookies.set(cookie);
    });
    return redirectResponse;
  }

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => {
            request.cookies.set(name, value);
          });

          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    },
  );

  // This refreshes the session and validates it with Supabase Auth.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isSignInRoute = pathname === "/sign-in";
  const authError = request.nextUrl.searchParams.get("error");
  const isKnownAuthError = new Set([
    "missing_code",
    "authentication_failed",
    "user_not_found",
    "profile_fetch_failed",
  ]).has(authError ?? "");
  const isProtectedPage =
    pathname === "/onboarding" ||
    pathname === "/feed" ||
    pathname.startsWith("/feed/") ||
    pathname === "/feedback" ||
    pathname.startsWith("/sessions/");

  if (user) {
    const { data: profile, error: profileError } = await supabase
      .from("users")
      .select("is_suspended")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Failed to fetch profile data", profileError);
    }

    if (profile?.is_suspended && pathname !== "/suspended") {
      if (pathname.startsWith("/api/")) {
        const forbidden = NextResponse.json(
          { error: "Your account is suspended." },
          { status: 403 },
        );
        response.cookies.getAll().forEach((cookie) => {
          forbidden.cookies.set(cookie);
        });
        return forbidden;
      }

      return redirectWithCookies(new URL("/suspended", request.url));
    }
  }

  if (isProtectedPage && !user) {
    const signInUrl = new URL("/sign-in", request.url);
    return redirectWithCookies(signInUrl);
  }

  if (isSignInRoute && user && !isKnownAuthError) {
    const destination = new URL("/onboarding", request.url);
    return redirectWithCookies(destination);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Run for app pages, excluding static assets and Next.js internals.
     * API routes keep their own authentication and authorization checks.
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
