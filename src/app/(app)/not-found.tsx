import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { StatusPanel } from "@/components/status/status-panel";

// Shown when a page inside the shell calls notFound(). Unmatched URLs go to
// the root not-found.tsx instead. The session-specific 404 is task F3.
export default function AppNotFound() {
  return (
    <StatusPanel
      eyebrow="404"
      title="We couldn't find that"
      description="It may have been removed, or the link may be wrong."
    >
      <Link href="/feed" className={buttonVariants()}>
        Back to feed
      </Link>
    </StatusPanel>
  );
}
