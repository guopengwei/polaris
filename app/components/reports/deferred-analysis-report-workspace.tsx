import { lazy, Suspense } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";

type WorkspaceModule = typeof import("./analysis-report-workspace");
type WorkspaceProps = Parameters<
  WorkspaceModule["VersionedAnalysisReportWorkspace"]
>[0];

const LazyAnalysisReportWorkspace = lazy(() =>
  import("./analysis-report-workspace").then((module) => ({
    default: module.VersionedAnalysisReportWorkspace,
  })),
);

export function DeferredAnalysisReportWorkspace(props: WorkspaceProps) {
  return (
    <Suspense
      fallback={
        <Card aria-busy="true">
          <CardHeader>
            <CardTitle>{props.title}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Skeleton className="h-8 w-1/3" />
            <Skeleton className="h-32 w-full" />
          </CardContent>
        </Card>
      }
    >
      <LazyAnalysisReportWorkspace {...props} />
    </Suspense>
  );
}
