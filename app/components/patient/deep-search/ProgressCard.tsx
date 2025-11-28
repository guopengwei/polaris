import { SparklesIcon } from "lucide-react";

import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";
import {
  StatusBadge,
  type StatusBadgeProps,
} from "~/components/ui/status-badge";
import { DEFAULT_DEEP_SEARCH_ROUNDS } from "~/lib/constants/deep-search";
import { useTranslations } from "~/lib/i18n/context";
import type {
  DeepSearchReportView,
  DeepSearchRoundDetails,
} from "~/lib/services/deep-search-worker.server";

type ProgressCardProps = {
  report: DeepSearchReportView["report"];
  rounds: DeepSearchRoundDetails[];
};

const KNOWN_STATUSES = ["queued", "processing", "completed", "failed"] as const;

export function DeepSearchProgressCard({ report, rounds }: ProgressCardProps) {
  const t = useTranslations().dashboard.deepSearch;

  const completedRounds = rounds.length;
  const totalRounds = report.totalRounds || DEFAULT_DEEP_SEARCH_ROUNDS;
  const currentRound = report.currentRound || 0;

  // Use currentRound for live progress during processing, completedRounds when done
  const progressRounds =
    report.status === "processing" ? currentRound : completedRounds;
  const progressValue =
    totalRounds > 0 ? Math.min((progressRounds / totalRounds) * 100, 100) : 0;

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
      <CardContent>
        <p className="text-muted-foreground text-sm">
          {report.status === "queued"
            ? "Your deep search is queued and will start shortly..."
            : report.status === "processing"
              ? "Researching and analyzing sources. This may take a few minutes..."
              : report.status === "failed"
                ? "Something went wrong during the search. Please try again."
                : null}
        </p>
      </CardContent>
    </Card>
  );
}
