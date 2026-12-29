import { HugeiconsIcon } from "@hugeicons/react";
import {
  CheckmarkCircle02Icon,
  SquareLock02Icon,
  UserMultipleIcon,
} from "@hugeicons/core-free-icons";
import { GENDER_PREFRENCES_LABELS, type GenderPreference } from "@/lib/constants";
import { cn } from "@/lib/utils";

// Small labels shared by the feed card and the session page.

export function CourseTag({ code, title }: { code: string; title: string }) {
  return (
    <span
      title={title}
      className="inline-flex h-6 items-center rounded bg-slate-100 px-2 text-xs font-semibold text-slate-600"
    >
      {code}
    </span>
  );
}

export function RoomBookedTag() {
  return (
    <Tag icon={CheckmarkCircle02Icon} className="bg-green-100 text-green-800">
      Room booked
    </Tag>
  );
}

const GENDER_STYLES: Record<GenderPreference, string> = {
  open_to_all: "bg-slate-100 text-slate-600",
  women_only: "bg-pink-100 text-pink-800",
  men_only: "bg-indigo-100 text-indigo-800",
};

export function GenderTag({ preference }: { preference: GenderPreference }) {
  return (
    <Tag
      icon={preference === "open_to_all" ? UserMultipleIcon : SquareLock02Icon}
      className={GENDER_STYLES[preference]}
    >
      {GENDER_PREFRENCES_LABELS[preference]}
    </Tag>
  );
}

function Tag({
  icon,
  className,
  children,
}: {
  icon: typeof SquareLock02Icon;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded px-2 text-xs font-medium",
        className,
      )}
    >
      <HugeiconsIcon icon={icon} strokeWidth={2} aria-hidden className="size-3.5" />
      {children}
    </span>
  );
}
