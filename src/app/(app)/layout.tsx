import { AppHeader } from "@/components/app-shell/app-header";

// Shell for every signed-in route: /feed, /sessions/**.
// (app) is a route group, so it doesn't appear in the URL.
//
// No auth check here on purpose: layouts don't re-run when you navigate
// between pages inside them, so a check here would not protect child pages.
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AppHeader />
      <main className="flex flex-1 flex-col">{children}</main>
    </>
  );
}
