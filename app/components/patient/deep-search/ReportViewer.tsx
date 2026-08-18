import { useMemo, useState } from "react";

import { AiDataQualityCard } from "~/components/patient/ai-data-quality-card";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Markdown } from "~/components/ui/markdown";
import { Skeleton } from "~/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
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
  const viewerCopy = t.reportViewer;
  const [activeTab, setActiveTab] = useState("answer");

  const keyCitations = useMemo(() => citations.slice(0, 5), [citations]);
  const showViewAllSourcesButton = citations.length > keyCitations.length;

  if (!report) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{viewerCopy.emptyTitle}</CardTitle>
          <CardDescription>{viewerCopy.emptyDescription}</CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          {viewerCopy.emptyHelper}
        </CardContent>
      </Card>
    );
  }

  if (report.status === "failed") {
    const failureCode = report.metadata?.failureCode;
    const failureMessage =
      failureCode === "grounding_unavailable"
        ? viewerCopy.helpers.groundingUnavailable
        : failureCode === "evidence_validation_failed"
          ? viewerCopy.helpers.evidenceValidationFailed
          : viewerCopy.helpers.failed;
    return (
      <Card>
        <CardHeader>
          <CardTitle>{viewerCopy.status.failed}</CardTitle>
          <CardDescription>{failureMessage}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const awaitingFinalReport =
    report.status !== "completed" || !report.fullReport;

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => setActiveTab(value)}
      className="w-full"
    >
      <AiDataQualityCard
        updatedAt={report.completedAt ?? report.updatedAt}
        documentCount={report.patientSnapshotDocumentCount}
        sourceCount={citations.length}
        hasNewerData={report.hasNewerPatientSnapshot}
        className="mb-4"
      />

      <div className="mb-4 rounded-lg bg-muted p-1">
        <TabsList className="scrollbar-hide scroll-momentum flex h-auto w-full flex-nowrap justify-start gap-1 overflow-x-auto bg-transparent p-0 md:h-auto md:flex-wrap md:overflow-visible">
          <TabsTrigger
            value="answer"
            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
            title={viewerCopy.tabs.answer}
          >
            {viewerCopy.tabs.answer}
          </TabsTrigger>
          <TabsTrigger
            value="sources"
            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
            title={viewerCopy.tabs.sources}
          >
            {viewerCopy.tabs.sources}
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value="answer" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{viewerCopy.mainReport.title}</CardTitle>
          </CardHeader>
          <CardContent>
            {awaitingFinalReport ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-11/12" />
                <p className="text-muted-foreground text-sm">
                  {viewerCopy.mainReport.pending}
                </p>
              </div>
            ) : (
              <Markdown className="report-rich-text [&>*]:overflow-wrap-anywhere">
                {report.fullReport ?? ""}
              </Markdown>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{viewerCopy.answer.keySourcesTitle}</CardTitle>
            <CardDescription>
              {viewerCopy.answer.keySourcesDescription}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <DeepSearchCitationList citations={keyCitations} />
            {showViewAllSourcesButton ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setActiveTab("sources")}
              >
                {viewerCopy.answer.viewAllSources}
              </Button>
            ) : null}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="sources" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{viewerCopy.references.title}</CardTitle>
            <CardDescription>
              {viewerCopy.references.description}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DeepSearchCitationList citations={citations} />
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
