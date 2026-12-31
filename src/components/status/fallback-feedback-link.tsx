"use client";

import { usePathname } from "next/navigation";
import { getFeedbackUrl } from "@/lib/feedback-url";

/**
 * Link to the feedback form outside the app, for places where /feedback may not
 * be reachable: the error pages and sign-in. Shows nothing when
 * NEXT_PUBLIC_FEEDBACK_URL isn't set.
 */
export function FallbackFeedbackLink({
  children,
}: {
  children: React.ReactNode;
}) {
  const url = getFeedbackUrl(usePathname());
  if (!url) return null;

  return (
    <a
      href={url}
      // A form opens in a new tab so the student keeps their place. A mailto:
      // link would leave an empty tab behind.
      {...(!url.startsWith("mailto:") && {
        target: "_blank",
        rel: "noopener noreferrer",
      })}
      className="underline underline-offset-4 hover:text-foreground"
    >
      {children}
    </a>
  );
}
