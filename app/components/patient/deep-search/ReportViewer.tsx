import { Streamdown } from "streamdown";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Skeleton } from "~/components/ui/skeleton";
import { useTranslations } from "~/lib/i18n/context";
import type {
  DeepSearchCitationDetails,
  DeepSearchReportView,
} from "~/lib/services/deep-search-worker.server";
import { DeepSearchCitationList } from "./CitationList";

type ReportViewerProps = {
  report: DeepSearchReportView["report"] | null;
  citations: DeepSearchCitationDetails[];
};

export function DeepSearchReportViewer({
  report,
  citations,
}: ReportViewerProps) {
  const t = useTranslations().dashboard.deepSearch;
  if (!report) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t.reportViewer.emptyTitle}</CardTitle>
          <CardDescription>{t.reportViewer.emptyDescription}</CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          {t.reportViewer.emptyHelper}
        </CardContent>
      </Card>
    );
  }

  const awaitingFinalReport =
    report.status !== "completed" || !report.fullReport;
  const mainReportDescription = t.reportViewer.mainReport.description;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t.reportViewer.mainReport.title}</CardTitle>
          {mainReportDescription ? (
            <CardDescription>{mainReportDescription}</CardDescription>
          ) : null}
        </CardHeader>
        <CardContent>
          {awaitingFinalReport ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <p className="text-muted-foreground text-sm">
                {t.reportViewer.mainReport.pending}
              </p>
            </div>
          ) : (
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <Streamdown>{report.fullReport ?? ""}</Streamdown>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t.reportViewer.references.title}</CardTitle>
          <CardDescription>
            {t.reportViewer.references.description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeepSearchCitationList citations={citations} />
        </CardContent>
      </Card>
    </div>
  );
}
