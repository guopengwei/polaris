import { lazy, Suspense } from "react";
import { Skeleton } from "~/components/ui/skeleton";

type RecentActivityModule = typeof import("./recent-activity");
type RecentActivityProps = Parameters<
  RecentActivityModule["RecentActivity"]
>[0];

const LazyRecentActivity = lazy(() =>
  import("./recent-activity").then((module) => ({
    default: module.RecentActivity,
  })),
);

export function DeferredRecentActivity(props: RecentActivityProps) {
  return (
    <Suspense
      fallback={
        <div className="space-y-3 rounded-lg border p-4" aria-busy="true">
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-20 w-full" />
        </div>
      }
    >
      <LazyRecentActivity {...props} />
    </Suspense>
  );
}
