"use client"; // Error boundaries must be Client Components

import { ErrorView } from "@/components/status/error-view";

// Catches errors thrown in /feed and /sessions/**. It sits inside the (app)
// layout, so the header stays visible and usable while the error shows.
export default function AppError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  return (
    <ErrorView error={error} retry={retry} homeHref="/feed" homeLabel="Back to feed" />
  );
}
