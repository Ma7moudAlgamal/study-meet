"use client"; // Error boundaries must be Client Components

import { ErrorView } from "@/components/status/error-view";

// Catches errors in pages outside the (app) shell: /sign-in, /onboarding.
// It does NOT catch errors in the root layout itself (that would need
// global-error.tsx; the root layout does no data fetching, so it can't fail).
export default function RootError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return <ErrorView error={error} retry={retry} homeHref="/" homeLabel="Go home" />;
}
