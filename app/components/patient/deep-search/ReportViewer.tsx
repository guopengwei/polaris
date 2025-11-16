import { SparklesIcon } from "lucide-react";
import { Streamdown } from "streamdown";

import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";
import { Skeleton } from "~/components/ui/skeleton";
import {
  StatusBadge,
  type StatusBadgeProps,
} from "~/components/ui/status-badge";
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

const KNOWN_STATUSES = ["queued", "processing", "completed", "failed"] as const;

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

  const completedRounds = rounds.length;
  const totalRounds = report.totalRounds || 3;
  const currentRound = report.currentRound || 0;
  // Use currentRound for live progress during processing, completedRounds when done
  const progressRounds =
    report.status === "processing" ? currentRound : completedRounds;
  const progressValue =
    totalRounds > 0 ? Math.min((progressRounds / totalRounds) * 100, 100) : 0;
  const awaitingFinalReport =
    report.status !== "completed" || !report.fullReport;
  const badgeStatus: StatusBadgeProps["status"] = KNOWN_STATUSES.includes(
    report.status as (typeof KNOWN_STATUSES)[number],
  )
    ? (report.status as StatusBadgeProps["status"])
    : "pending";

  // Generate detailed status message
  const getStatusMessage = () => {
    if (report.status === "completed") {
      return t?.reportViewer.status?.completed ?? "Completed";
    }
    if (report.status === "failed") {
      return t?.reportViewer.status?.failed ?? "Failed";
    }
    if (report.status === "queued") {
      return t?.reportViewer.status?.queued ?? "Queued";
    }
    if (report.status === "processing") {
      if (currentRound === 1) {
        return (
          t?.reportViewer.status?.round1 ?? "Round 1: Landscape Scan (Broad)"
        );
      }
      if (currentRound === 2) {
        return t?.reportViewer.status?.round2 ?? "Round 2: Deep Dive";
      }
      if (currentRound === 3) {
        return t?.reportViewer.status?.round3 ?? "Round 3: Validation";
      }
      if (currentRound > totalRounds) {
        return (
          t?.reportViewer.status?.generating ?? "Generating final report..."
        );
      }
      return t?.reportViewer.status?.researching ?? "Researching";
    }
    return t?.reportViewer.status?.researching ?? "Researching";
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="text-2xl">
                {t?.reportViewer.headerTitle ?? "Gemini Deep Search"}
              </CardTitle>
              <CardDescription className="text-sm">
                {report.userQuery}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                status={badgeStatus}
                pulse={
                  report.status === "processing" || report.status === "queued"
                }
              >
                {getStatusMessage()}
              </StatusBadge>
              <Badge variant="outline">
                <SparklesIcon className="mr-1 size-3.5" aria-hidden />
                {report.model}
              </Badge>
            </div>
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between font-medium text-muted-foreground text-xs">
              <span>{t?.reportViewer.progressLabel ?? "Round progress"}</span>
              <span>
                {completedRounds}/{totalRounds}
              </span>
            </div>
            <Progress value={progressValue} />
          </div>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            {t?.reportViewer.patientContext?.title ?? "Patient context"}
          </CardTitle>
          <CardDescription>
            {t?.reportViewer.patientContext?.description ??
              "Snapshot + biomarkers shared with the research worker."}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-border/60 bg-muted/40 p-4 text-sm leading-relaxed">
            <p className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
              {t?.reportViewer.patientContext?.contextTitle ??
                "Context snapshot"}
            </p>
            <p className="mt-2 text-foreground">
              {report.contextSummary ??
                t?.reportViewer.patientContext?.contextEmpty ??
                "No context snapshot available."}
            </p>
          </div>
          <div className="rounded-lg border border-border/60 bg-muted/40 p-4 text-sm leading-relaxed">
            <p className="font-semibold text-muted-foreground text-xs uppercase tracking-wide">
              {t?.reportViewer.patientContext?.biomarkerTitle ??
                "Biomarker summary"}
            </p>
            <p className="mt-2 whitespace-pre-line text-foreground">
              {report.biomarkerContext ??
                t?.reportViewer.patientContext?.biomarkerEmpty ??
                "No biomarker data provided."}
            </p>
          </div>
        </CardContent>
      </Card>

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
