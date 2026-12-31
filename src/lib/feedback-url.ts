// The feedback form outside the app, for when the app itself is what's broken.
// "Send feedback" in the account menu goes to /feedback instead.
//
// NEXT_PUBLIC_FEEDBACK_URL is a full link with PAGE_PATH where the current page
// should be filled in, e.g.
//   https://docs.google.com/forms/d/e/<id>/viewform?usp=pp_url&entry.<n>=PAGE_PATH
//   mailto:<address>?subject=StudyMeet%20problem&body=Page:%20PAGE_PATH
//
// It's an env var so that the form or address isn't committed to the repo.
// NEXT_PUBLIC_ values are fixed at build time: after changing it on Vercel,
// redeploy.
const TEMPLATE = process.env.NEXT_PUBLIC_FEEDBACK_URL;

/** Returns null when no feedback link is configured. */
export function getFeedbackUrl(pagePath: string): string | null {
  if (!TEMPLATE) return null;
  return TEMPLATE.replaceAll("PAGE_PATH", () => encodeURIComponent(pagePath));
}
