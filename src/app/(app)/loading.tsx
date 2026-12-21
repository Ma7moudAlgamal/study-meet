import { PageLoader } from "@/components/status/page-loader";

// Shown in the content area while a /feed or /sessions page loads; the header
// stays put. This only works because the (app) layout fetches no data. A layout
// that reads cookies or queries Supabase blocks navigation before this appears.
export default function AppLoading() {
  return <PageLoader />;
}
