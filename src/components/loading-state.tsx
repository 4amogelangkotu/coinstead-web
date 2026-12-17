import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// Placeholder shown while a page's data loads. The shapes hint at the layout to come,
// and the status role tells screen readers the page is loading.
export function LoadingState({
  variant = "rows",
  count,
  className,
}: {
  variant?: "rows" | "cards";
  count?: number;
  className?: string;
}) {
  const items = Array.from({ length: count ?? (variant === "cards" ? 3 : 6) });

  return (
    <div role="status" className={className}>
      <span className="sr-only">Loading</span>
      {variant === "cards" ? (
        <div aria-hidden className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((_, i) => (
            <Skeleton key={i} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : (
        <div aria-hidden className="flex flex-col gap-3">
          {items.map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="size-8 shrink-0 rounded-full" />
              <div className="flex flex-1 flex-col gap-1.5">
                <Skeleton className={cn("h-3.5", i % 2 === 0 ? "w-1/2" : "w-2/3")} />
                <Skeleton className="h-3 w-1/4" />
              </div>
              <Skeleton className="h-4 w-16" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
