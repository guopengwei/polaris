import { formatDistanceToNowStrict } from "date-fns";
import { Button } from "~/components/ui/button";
import {
  StatusBadge,
  type StatusBadgeProps,
} from "~/components/ui/status-badge";
import { DEFAULT_DEEP_SEARCH_ROUNDS } from "~/lib/constants/deep-search";
import { useTranslations } from "~/lib/i18n/context";
import type { DeepSearchReportSummary } from "~/lib/services/deep-search-worker.server";
import { cn } from "~/lib/utils";

type ReportCardProps = {
  report: DeepSearchReportSummary;
  isActive?: boolean;
  onSelect?: (reportId: string) => void;
};

const KNOWN_STATUSES = ["queued", "processing", "completed", "failed"] as const;

export function DeepSearchReportCard({
  report,
  isActive,
  onSelect,
}: ReportCardProps) {
  const t = useTranslations().dashboard.deepSearch;
  const statusLabels: Record<string, string> = t?.reportCard?.status ?? {
    queued: "Queued",
    processing: "Processing",
    completed: "Completed",
    failed: "Failed",
  };
  const completedLabel = report.completedAt
    ? formatDistanceToNowStrict(new Date(report.completedAt), {
        addSuffix: true,
      })
    : (t?.reportCard?.inProgress ?? "In progress");
  const statusLabel = statusLabels[report.status] ?? report.status;
  const badgeStatus: StatusBadgeProps["status"] = KNOWN_STATUSES.includes(
    report.status as (typeof KNOWN_STATUSES)[number],
  )
    ? (report.status as StatusBadgeProps["status"])
    : "pending";
  const totalRoundTarget =
    report.totalRounds > 0 ? report.totalRounds : DEFAULT_DEEP_SEARCH_ROUNDS;
  const currentRound = Math.max(report.currentRound ?? 0, 0);
  const completedRounds = Math.min(
    report.status === "completed"
      ? totalRoundTarget
      : report.status === "processing"
        ? Math.max(currentRound - 1, 0)
        : currentRound,
    totalRoundTarget,
  );
  const canOpenReport =
    report.status === "completed" ||
    (report.status === "failed" &&
      (report.citationCount > 0 || completedRounds > 0));

  return (
    <div
      className={cn(
        "w-full rounded-xl border px-4 py-3 transition-colors",
        isActive
          ? "border-primary/80 bg-primary/5"
          : "border-border/60 bg-card",
      )}
    >
      <div className="flex items-center justify-between gap-3">
        <StatusBadge
          status={badgeStatus}
          pulse={report.status === "processing" || report.status === "queued"}
        >
          {statusLabel}
        </StatusBadge>
        <span className="text-muted-foreground text-xs">{completedLabel}</span>
      </div>
      <p className="mt-2 line-clamp-2 font-medium text-foreground text-sm">
        {report.userQuery}
      </p>
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-muted-foreground text-xs">
          <span>
            {report.citationCount}{" "}
            {t?.reportCard?.citationsLabel ?? "citations"}
          </span>
          <span>
            {report.status === "completed"
              ? (t?.reportCard?.readyLabel ?? "Report ready")
              : (
                  t?.reportCard?.roundProgressTemplate ??
                  "Round progress {done} / {total}"
                )
                  .replace("{done}", String(completedRounds))
                  .replace("{total}", String(totalRoundTarget))}
          </span>
        </div>
        {canOpenReport && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => onSelect?.(report.id)}
          >
            View
          </Button>
        )}
      </div>
    </div>
  );
}
