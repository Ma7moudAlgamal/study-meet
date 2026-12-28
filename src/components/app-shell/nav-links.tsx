"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// Client Component because it needs the current pathname to mark the active
// link, and layouts don't re-render on navigation (so a Server Component
// would show a stale "active" state).

const NAV_ITEMS = [
  { href: "/feed", label: "Browse Sessions", isActive: (p: string) => p === "/feed" || p.startsWith("/feed/") },
  { href: "/sessions/mine", label: "My Sessions", isActive: (p: string) => p === "/sessions/mine" },
  { href: "/sessions/new", label: "Create Session", isActive: (p: string) => p === "/sessions/new" },
] as const;

export function NavLinks({ className }: { className?: string }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className={className}>
      {/* Mobile: three equal tabs under the brand. sm+: inline, underlined. */}
      <ul className="grid grid-cols-3 sm:flex sm:h-full sm:gap-6">
        {NAV_ITEMS.map((item) => {
          const active = item.isActive(pathname);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-11 items-center justify-center px-1 text-[13px] font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50",
                  "sm:h-full sm:px-0 sm:text-sm",
                  "aria-[current=page]:text-primary aria-[current=page]:shadow-[inset_0_-2px_0_var(--primary)]",
                )}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
