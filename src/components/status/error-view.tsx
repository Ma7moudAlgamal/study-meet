"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { FallbackFeedbackLink } from "./fallback-feedback-link";
import { StatusPanel } from "./status-panel";

type ErrorViewProps = {
  error: Error & { digest?: string };
  retry: () => void;
  homeHref: string;
  homeLabel: string;
};

// Body of every error.tsx. Kept in one place so the root and (app) boundaries
// can't drift apart.
export function ErrorView({ error, retry, homeHref, homeLabel }: ErrorViewProps) {
  useEffect(() => {
    // Shows up in the browser console. Server-side errors are also in the
    // Vercel function logs, findable by the digest below.
    console.error(error);
  }, [error]);

  return (
    <StatusPanel
      eyebrow="Error"
      title="Something went wrong"
      description={
        <>
          <p>
            We couldn&apos;t load this page. It&apos;s usually temporary, so
            try again in a moment.
          </p>
          {/* In production, Next replaces server error messages with a generic
              one so nothing sensitive leaks, so only show it in dev. */}
          {process.env.NODE_ENV === "development" && (
            <p className="mt-3 rounded-md bg-muted px-3 py-2 text-left font-mono text-xs break-words text-foreground">
              {error.message}
            </p>
          )}
        </>
      }
      footnote={
        <>
          {/* The digest matches the server-side log entry. If a tester reports
              a problem, this is what lets you find their exact error. */}
          {error.digest && <p>Reference: {error.digest}</p>}
          <FallbackFeedbackLink>Tell us about this problem</FallbackFeedbackLink>
        </>
      }
    >
      {/* retry() re-fetches the server data and re-renders. reset() would
          only re-render, which won't help when the server call failed. */}
      <Button onClick={() => retry()}>Try again</Button>
      <Link href={homeHref} className={buttonVariants({ variant: "outline" })}>
        {homeLabel}
      </Link>
    </StatusPanel>
  );
}
