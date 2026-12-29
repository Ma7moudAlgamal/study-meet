"use client";

import { useTransition } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "@base-ui/react/menu";
import { HugeiconsIcon } from "@hugeicons/react";
import { Comment01Icon, Logout03Icon } from "@hugeicons/core-free-icons";
import { signOut } from "@/app/auth/actions";
import { getFeedbackUrl } from "@/lib/feedback-url";

type AccountMenuButtonProps = {
  initials: string;
  name: string;
  email: string;
};

// A "Profile" item belongs here once that page exists (POST-MVP).
export function AccountMenuButton({
  initials,
  name,
  email,
}: AccountMenuButtonProps) {
  // Inside a transition, a failed sign-out reaches error.tsx instead of being
  // lost as an unhandled promise rejection.
  const [isPending, startTransition] = useTransition();
  const feedbackUrl = getFeedbackUrl(usePathname());

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Account menu"
        disabled={isPending}
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-semibold text-indigo-800 transition-colors outline-none hover:bg-indigo-200 focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50"
      >
        {initials}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner align="end" sideOffset={8} className="isolate z-50">
          <Menu.Popup className="min-w-52 origin-(--transform-origin) rounded-md bg-popover p-1 text-sm text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
            <div className="mb-1 max-w-64 border-b px-2 pt-1.5 pb-2">
              {name && <p className="truncate font-medium">{name}</p>}
              <p className="truncate text-xs text-muted-foreground">{email}</p>
            </div>
            {feedbackUrl && (
              <Menu.LinkItem
                href={feedbackUrl}
                closeOnClick
                // A form opens in a new tab so the student keeps their place.
                // A mailto: link would leave an empty tab behind.
                {...(!feedbackUrl.startsWith("mailto:") && {
                  target: "_blank",
                  rel: "noopener noreferrer",
                })}
                className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 outline-hidden select-none data-highlighted:bg-muted"
              >
                <HugeiconsIcon icon={Comment01Icon} strokeWidth={2} aria-hidden className="size-4" />
                Report a problem
              </Menu.LinkItem>
            )}
            <Menu.Item
              onClick={() => startTransition(() => signOut())}
              className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-destructive outline-hidden select-none data-highlighted:bg-destructive/10"
            >
              <HugeiconsIcon icon={Logout03Icon} strokeWidth={2} aria-hidden className="size-4" />
              Sign out
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
