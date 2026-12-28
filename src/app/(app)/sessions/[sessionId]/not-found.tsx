import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { StatusPanel } from "@/components/status/status-panel";

// Shown when the session page calls notFound(): an unknown id, or something
// that isn't a valid id at all.
//
// Until G2 adds the access-denied page, it also covers sessions hidden by RLS,
// so the text must not claim that the session doesn't exist.
export default function SessionNotFound() {
  return (
    <StatusPanel
      eyebrow="404"
      title="We couldn't find that session"
      description="It may have been removed, or the link may be wrong."
    >
      <Link href="/feed" className={buttonVariants()}>
        Browse sessions
      </Link>
    </StatusPanel>
  );
}
