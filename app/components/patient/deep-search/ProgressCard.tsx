import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import {
  StatusBadge,
  type StatusBadgeProps,
} from "~/components/ui/status-badge";
import { DEFAULT_DEEP_SEARCH_ROUNDS } from "~/lib/constants/deep-search";
import { useTranslations } from "~/lib/i18n/context";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import type {
  DeepSearchReportView,
  DeepSearchRoundDetails,
} from "~/lib/services/deep-search-worker.server";

type ProgressCardProps = {
  report: DeepSearchReportView["report"];
  rounds: DeepSearchRoundDetails[];
};

const KNOWN_STATUSES = ["queued", "processing", "completed", "failed"] as const;

export function DeepSearchProgressCard({ report }: ProgressCardProps) {
  const t = useTranslations().dashboard.deepSearch;
  const helpers = t.reportViewer.helpers;

  const totalRounds = report.totalRounds || DEFAULT_DEEP_SEARCH_ROUNDS;
  const currentRound = report.currentRound || 0;
  const phase =
    typeof report.metadata?.phase === "string" ? report.metadata.phase : null;

  const badgeStatus: StatusBadgeProps["status"] = KNOWN_STATUSES.includes(
    report.status as (typeof KNOWN_STATUSES)[number],
  )
    ? (report.status as StatusBadgeProps["status"])
    : "pending";

  // Generate detailed status message
  const getStatusMessage = () => {
    if (report.status === "completed") {
      return t.reportViewer.status.completed;
    }
    if (report.status === "failed") {
      return t.reportViewer.status.failed;
    }
    if (report.status === "queued") {
      return t.reportViewer.status.queued;
    }
    if (report.status === "processing") {
      if (phase === "finalizing") {
        return t.reportViewer.status.generating;
      }
      if (currentRound === 1) {
        return t.reportViewer.status.round1;
      }
      if (currentRound === 2) {
        return t.reportViewer.status.round2;
      }
      if (currentRound === 3) {
        return t.reportViewer.status.round3;
      }
      if (currentRound > totalRounds) {
        return t.reportViewer.status.generating;
      }
      return t.reportViewer.status.researching;
    }
    return t.reportViewer.status.researching;
  };

  return (
    <Card mobilePresentation="card">
      <CardHeader className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <CardTitle className="text-2xl">
              {t.reportViewer.headerTitle}
            </CardTitle>
            <CardDescription className="text-sm">
              {report.userQuery}
            </CardDescription>
          </div>
          <StatusBadge
            status={badgeStatus}
            pulse={isActiveOrPendingLlmJobStatus(report.status)}
          >
            {getStatusMessage()}
          </StatusBadge>
        </div>
        {report.status === "processing" ? (
          <p className="font-medium text-muted-foreground text-xs">
            {getStatusMessage()}
          </p>
        ) : null}
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-sm">
          {report.status === "queued"
            ? helpers.queued
            : report.status === "processing"
              ? helpers.processing
              : report.status === "failed"
                ? helpers.failed
                : null}
        </p>
      </CardContent>
    </Card>
  );
}
