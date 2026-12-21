import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { StatusPanel } from "@/components/status/status-panel";

// Every URL that matches no route lands here, including ones under /feed or
// /sessions, so this renders without the app header.
export default function RootNotFound() {
  return (
    <StatusPanel
      eyebrow="404"
      title="Page not found"
      description="That link doesn't go anywhere. It may be mistyped, or the page may have moved."
    >
      <Link href="/" className={buttonVariants()}>
        Go home
      </Link>
    </StatusPanel>
  );
}
