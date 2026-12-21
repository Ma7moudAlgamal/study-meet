import Link from "next/link";
import { NavLinks } from "./nav-links";
import SignOutButton from "@/components/app-shell/sign-out-button";

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      {/*
        Mobile (<640px): row 1 = brand, row 2 = full-width nav tabs.
        sm+: one 56px row, brand left, nav right.
      */}
      <div className="mx-auto flex max-w-5xl flex-wrap items-center px-4 sm:h-14 sm:flex-nowrap sm:gap-6">
        <Link
          href="/feed"
          className="flex h-12 items-center text-base font-semibold tracking-tight sm:h-auto"
        >
          Study<span className="text-primary">Meet</span>
        </Link>

        <SignOutButton className="ml-auto sm:ml-0 sm:order-last" />

        <NavLinks className="-mx-4 w-[calc(100%+2rem)] border-t sm:mx-0 sm:ml-auto sm:w-auto sm:border-t-0" />
      </div>
    </header>
  );
}
