import { useMemo, useState } from "react";

import { AiDataQualityCard } from "~/components/patient/ai-data-quality-card";
import {
  type ReportViewMode,
  ReportViewModeToggle,
} from "~/components/patient/report-view-mode-toggle";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "~/components/ui/collapsible";
import { Markdown } from "~/components/ui/markdown";
import { Skeleton } from "~/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { useTranslations } from "~/lib/i18n/context";
import type {
  DeepSearchCitationDetails,
  DeepSearchReportView,
  DeepSearchRoundDetails,
} from "~/lib/services/deep-search-worker.server";

import { DeepSearchCitationList } from "./CitationList";
import { RoundBreakdown } from "./RoundBreakdown";

type ReportViewerProps = {
  report: DeepSearchReportView["report"] | null;
  citations: DeepSearchCitationDetails[];
  rounds?: DeepSearchRoundDetails[];
};

export function DeepSearchReportViewer({
  report,
  citations,
  rounds = [],
}: ReportViewerProps) {
  const t = useTranslations().dashboard.deepSearch;
  const viewerCopy = t.reportViewer;
  const [activeTab, setActiveTab] = useState("answer");
  const [showTechnicalDetails, setShowTechnicalDetails] = useState(false);

  const keyCitations = useMemo(() => citations.slice(0, 5), [citations]);
  const showViewAllSourcesButton = citations.length > keyCitations.length;
  const rawRounds = useMemo(
    () => rounds.filter((round) => Boolean(round.rawResponse?.trim().length)),
    [rounds],
  );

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

  const awaitingFinalReport =
    report.status !== "completed" || !report.fullReport;
  const viewMode: ReportViewMode =
    activeTab === "answer" ? "simple" : "clinical";

  return (
    <Tabs
      value={activeTab}
      onValueChange={(value) => setActiveTab(value)}
      className="w-full"
    >
      <ReportViewModeToggle
        value={viewMode}
        onChange={(mode) =>
          setActiveTab(mode === "simple" ? "answer" : "details")
        }
        className="mb-4"
      />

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
            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background/70 data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
            title={viewerCopy.tabs.answer}
          >
            {viewerCopy.tabs.answer}
          </TabsTrigger>
          <TabsTrigger
            value="sources"
            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background/70 data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
            title={viewerCopy.tabs.sources}
          >
            {viewerCopy.tabs.sources}
          </TabsTrigger>
          <TabsTrigger
            value="details"
            className="shrink-0 whitespace-nowrap rounded-full border border-border/60 bg-background/40 text-sm hover:bg-background/70 data-[state=active]:border-primary/30 data-[state=active]:shadow-none"
            title={viewerCopy.tabs.details}
          >
            {viewerCopy.tabs.details}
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
              <Markdown className="[&>*]:overflow-wrap-anywhere">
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

      <TabsContent value="details" className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>{viewerCopy.patientContext.title}</CardTitle>
            <CardDescription>
              {viewerCopy.patientContext.description}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <p className="font-semibold text-sm">
                {viewerCopy.patientContext.contextTitle}
              </p>
              {report.contextSummary ? (
                <Markdown className="[&>*]:overflow-wrap-anywhere text-sm leading-relaxed">
                  {report.contextSummary}
                </Markdown>
              ) : (
                <p className="text-muted-foreground text-sm">
                  {viewerCopy.patientContext.contextEmpty}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <p className="font-semibold text-sm">
                {viewerCopy.patientContext.biomarkerTitle}
              </p>
              {report.biomarkerContext ? (
                <Markdown className="[&>*]:overflow-wrap-anywhere text-sm leading-relaxed">
                  {report.biomarkerContext}
                </Markdown>
              ) : (
                <p className="text-muted-foreground text-sm">
                  {viewerCopy.patientContext.biomarkerEmpty}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <div>
            <h3 className="font-semibold">{viewerCopy.rounds.title}</h3>
            <p className="text-muted-foreground text-sm">
              {viewerCopy.rounds.description}
            </p>
          </div>

          {rounds.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {viewerCopy.rounds.awaitingFirst}
            </p>
          ) : (
            <div className="space-y-4">
              {rounds.map((round) => (
                <RoundBreakdown
                  key={round.id}
                  round={round}
                  defaultOpen={round.roundNumber === rounds.length}
                />
              ))}
            </div>
          )}
        </div>

        {rawRounds.length > 0 ? (
          <Collapsible
            open={showTechnicalDetails}
            onOpenChange={setShowTechnicalDetails}
            className="space-y-3"
          >
            <div className="flex flex-col gap-3 rounded-lg border border-border/60 bg-muted/10 p-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-1">
                <h3 className="font-semibold text-sm">
                  {viewerCopy.details.technicalTitle}
                </h3>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {viewerCopy.details.technicalDescription}
                </p>
              </div>
              <CollapsibleTrigger asChild>
                <Button variant="outline" size="sm" className="shrink-0">
                  {showTechnicalDetails
                    ? viewerCopy.details.hideTechnicalDetails
                    : viewerCopy.details.showTechnicalDetails}
                </Button>
              </CollapsibleTrigger>
            </div>
            <CollapsibleContent>
              <div className="space-y-4">
                {rawRounds.map((round) => (
                  <div
                    key={round.id}
                    className="rounded-lg border border-border/60 bg-background/60 p-4"
                  >
                    <p className="mb-2 font-semibold text-sm">
                      {viewerCopy.rounds.badgeTemplate.replace(
                        "{n}",
                        String(round.roundNumber),
                      )}
                    </p>
                    <pre className="max-h-[min(50svh,24rem)] overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-xs leading-relaxed">
                      {round.rawResponse}
                    </pre>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        ) : null}
      </TabsContent>
    </Tabs>
  );
}
