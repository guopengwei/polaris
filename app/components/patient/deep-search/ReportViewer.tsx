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
  DeepSearchRoundDetails,
} from "~/lib/services/deep-search-worker.server";
import { DeepSearchCitationList } from "./CitationList";
import { RoundBreakdown } from "./RoundBreakdown";

type ReportViewerProps = {
  report: DeepSearchReportView["report"] | null;
  rounds: DeepSearchRoundDetails[];
  citations: DeepSearchCitationDetails[];
};

export function DeepSearchReportViewer({
  report,
  rounds,
  citations,
}: ReportViewerProps) {
  const t = useTranslations().dashboard.deepSearch;
  if (!report) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>
            {t?.reportViewer.emptyTitle ?? "Deep Search report"}
          </CardTitle>
          <CardDescription>
            {t?.reportViewer.emptyDescription ??
              "Select a previous search to review results."}
          </CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          {t?.reportViewer.emptyHelper ??
            "Start a new deep search to generate a tailored research report with inline citations."}
        </CardContent>
      </Card>
    );
  }

  const totalRounds = report.totalRounds || 3;
  const awaitingFinalReport =
    report.status !== "completed" || !report.fullReport;

  return (
    <div className="space-y-6">
      {/* Compact header showing query */}
      <div className="space-y-2">
        <h2 className="font-semibold text-2xl tracking-tight">
          {t?.reportViewer.headerTitle ?? "Gemini Deep Search"}
        </h2>
        <p className="text-muted-foreground">{report.userQuery}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {t?.reportViewer.rounds?.title ?? "Research rounds"}
          </CardTitle>
          <CardDescription>
            {t?.reportViewer.rounds?.description ??
              "Each round builds on the previous one to surface higher-quality evidence."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {rounds.length === 0 && (
            <p className="text-muted-foreground text-sm">
              {t?.reportViewer.rounds?.awaitingFirst ??
                "Awaiting the first round results…"}
            </p>
          )}
          {rounds.map((round, index) => (
            <RoundBreakdown
              key={round.id}
              round={round}
              defaultOpen={index === 0}
            />
          ))}
          {rounds.length < totalRounds && (
            <p className="text-muted-foreground text-xs">
              {(
                t?.reportViewer.rounds?.queuedTemplate ??
                "{count} round(s) still queued."
              ).replace("{count}", String(totalRounds - rounds.length))}
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {t?.reportViewer.mainReport?.title ?? "Main report"}
          </CardTitle>
          <CardDescription>
            {t?.reportViewer.mainReport?.description ??
              "Markdown export generated after all rounds finish. Includes inline citations."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {awaitingFinalReport ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-11/12" />
              <p className="text-muted-foreground text-sm">
                {t?.reportViewer.mainReport?.pending ??
                  "Final report will appear once all rounds are complete."}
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
          <CardTitle>
            {t?.reportViewer.references?.title ?? "References"}
          </CardTitle>
          <CardDescription>
            {t?.reportViewer.references?.description ??
              "Inline citations map to the source list below."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DeepSearchCitationList citations={citations} />
        </CardContent>
      </Card>
    </div>
  );
}
