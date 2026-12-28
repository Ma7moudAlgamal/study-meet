import { Suspense } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { BookOpen02Icon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AccountMenu } from "./account-menu";
import { NavLinks } from "./nav-links";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      {/*
        Mobile (<640px): row 1 = brand + account, row 2 = full-width nav tabs.
        sm+: one row. The Create button needs lg to fit, and below that the
        nav has the same link.
      */}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between px-4 sm:h-14 sm:flex-nowrap sm:gap-6 sm:px-5">
        <Link
          href="/feed"
          className="flex h-12 items-center gap-2 text-lg font-semibold tracking-tight sm:h-auto"
        >
          <HugeiconsIcon
            icon={BookOpen02Icon}
            strokeWidth={2}
            aria-hidden
            className="size-5 text-primary"
          />
          StudyMeet
        </Link>

        <div className="flex items-center gap-3 sm:order-last">
          <Link
            href="/sessions/new"
            className={cn(
              buttonVariants({ size: "lg" }),
              "hidden rounded-lg px-4 text-[13px] font-semibold lg:inline-flex",
            )}
          >
            <HugeiconsIcon icon={PlusSignIcon} strokeWidth={2.5} aria-hidden className="size-3.5" />
            Create Session
          </Link>
          <Suspense
            fallback={<div className="size-8 rounded-full bg-indigo-100" />}
          >
            <AccountMenu />
          </Suspense>
        </div>

        <NavLinks className="-mx-4 w-[calc(100%+2rem)] border-t sm:mx-0 sm:h-full sm:w-auto sm:border-t-0" />
      </div>
    </header>
  );
}
