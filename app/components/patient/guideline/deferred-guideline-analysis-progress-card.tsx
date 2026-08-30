import { lazy, Suspense } from "react";
import { Card, CardContent } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import type { GuidelineAnalysisProgressCardProps } from "./GuidelineAnalysisProgressCard";

const LazyProgressCard = lazy(() =>
  import("./GuidelineAnalysisProgressCard").then((module) => ({
    default: module.GuidelineAnalysisProgressCard,
  })),
);

export function DeferredGuidelineAnalysisProgressCard(
  props: GuidelineAnalysisProgressCardProps,
) {
  return (
    <Suspense
      fallback={
        <Card aria-busy="true">
          <CardContent className="space-y-3 p-4">
            <Skeleton className="h-6 w-1/3" />
            <Skeleton className="h-16 w-full" />
          </CardContent>
        </Card>
      }
    >
      <LazyProgressCard {...props} />
    </Suspense>
  );
}
