import type { SessionBadge } from "@/lib/session-status";
import { cn } from "@/lib/utils";

const STYLES: Record<SessionBadge, string> = {
  Upcoming: "bg-blue-50 text-blue-700",
  Full: "bg-amber-100 text-amber-800",
  Ongoing: "bg-green-100 text-green-800",
  Completed: "bg-slate-100 text-slate-600",
  Cancelled: "bg-red-50 text-red-700",
};

export function SessionStatusBadge({ status }: { status: SessionBadge }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap",
        STYLES[status],
      )}
    >
      {status}
    </span>
  );
}
