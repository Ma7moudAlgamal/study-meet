import { cn } from "@/lib/utils";

// Shared layout for full-page status screens: errors, 404s, and (later)
// access-denied and suspended pages. No hooks, so it works in both Server
// Components (not-found) and Client Components (error boundaries).

type StatusPanelProps = {
  /** Small label above the title, e.g. "404" or "Error". */
  eyebrow?: string;
  title: string;
  description: React.ReactNode;
  /** Buttons / links. */
  children?: React.ReactNode;
  /** Small muted line under the actions, e.g. an error reference. */
  footnote?: React.ReactNode;
  className?: string;
};

export function StatusPanel({
  eyebrow,
  title,
  description,
  children,
  footnote,
  className,
}: StatusPanelProps) {
  return (
    <div
      className={cn(
        "flex flex-1 flex-col items-center justify-center px-4 py-16 text-center",
        className,
      )}
    >
      <div className="flex max-w-md flex-col items-center gap-3">
        {eyebrow && (
          <p className="text-sm font-medium text-primary">{eyebrow}</p>
        )}
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <div className="text-sm text-muted-foreground">{description}</div>
        {children && (
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
            {children}
          </div>
        )}
        {footnote && (
          <div className="mt-4 text-xs text-muted-foreground">{footnote}</div>
        )}
      </div>
    </div>
  );
}
