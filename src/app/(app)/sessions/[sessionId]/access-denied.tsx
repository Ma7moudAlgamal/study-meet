import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { StatusPanel } from "@/components/status/status-panel";

// Shown when the current user doesn't have access to this session,
// e.g. because they aren't a member of the course or they don't pass the gender preference.

// It doesn't hint at the reason why this session is inaccessible, because that could leak
// information about the existence of female and male only sessions..

export default function AccessDenied() {
  return (
    <StatusPanel
      eyebrow="Access Denied"
      title="You don't have access to this session"
      description="This session is not available to your account."
    >
      <Link href="/feed" className={buttonVariants()}>
        Browse sessions
      </Link>
    </StatusPanel>
  );
}
