import { Spinner } from "@/components/ui/spinner";

// Body of every loading.tsx. Deliberately plain: skeletons are POST-MVP polish.
export function PageLoader() {
  return (
    <div className="flex flex-1 items-center justify-center py-16 text-muted-foreground">
      <Spinner className="size-6" />
    </div>
  );
}
