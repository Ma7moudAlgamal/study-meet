"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/** Coming back sooner than this keeps what's on screen. */
const MIN_INTERVAL_MS = 5_000;

/**
 * Reloads the page's data when the student comes back to the tab, so spot
 * counts don't stay out of date. Stands in for live updates until realtime.
 *
 * Renders nothing. Add it to pages that show other people's changes, not to the
 * layout: a form like "Create session" has nothing to refresh.
 */
export function RefreshOnFocus() {
  const router = useRouter();

  useEffect(() => {
    // The page has just loaded, so its data is fresh.
    let lastRefresh = Date.now();

    function handleReturn() {
      if (document.visibilityState !== "visible") return;
      // Next.js reloads the whole page when a refresh can't reach the server.
      // Offline, that would swap the session for the browser's error page.
      if (!navigator.onLine) return;
      // Also stops the double refresh when both events fire at once.
      if (Date.now() - lastRefresh < MIN_INTERVAL_MS) return;

      lastRefresh = Date.now();
      // Keeps state and scroll position, unlike reloading the page.
      router.refresh();
    }

    // Switching tabs fires visibilitychange. Coming back from another window
    // that didn't cover this one only fires focus.
    document.addEventListener("visibilitychange", handleReturn);
    window.addEventListener("focus", handleReturn);
    return () => {
      document.removeEventListener("visibilitychange", handleReturn);
      window.removeEventListener("focus", handleReturn);
    };
  }, [router]);

  return null;
}
