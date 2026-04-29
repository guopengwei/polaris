import { Button } from "~/components/ui/button";
import {
  StatusBadge,
  type StatusBadgeProps,
} from "~/components/ui/status-badge";
import { useRelativeTimeFormatter } from "~/hooks/use-relative-time";
import { DEFAULT_DEEP_SEARCH_ROUNDS } from "~/lib/constants/deep-search";
import { useTranslations } from "~/lib/i18n/context";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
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
  const { common, dashboard } = useTranslations();
  const formatRelativeTime = useRelativeTimeFormatter();
  const t = dashboard.deepSearch;
  const statusLabels = t.reportCard.status;
  const completedLabel = report.completedAt
    ? formatRelativeTime(report.completedAt)
    : t.reportCard.inProgress;
  const statusLabel =
    statusLabels[report.status as keyof typeof statusLabels] ?? report.status;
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
        ? report.phase === "finalizing"
          ? totalRoundTarget
          : Math.max(currentRound - 1, 0)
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
          pulse={isActiveOrPendingLlmJobStatus(report.status)}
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
            {report.citationCount} {t.reportCard.citationsLabel}
          </span>
          <span>
            {report.status === "completed"
              ? t.reportCard.readyLabel
              : t.reportCard.roundProgressTemplate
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
            {common.actions.view}
          </Button>
        )}
      </div>
    </div>
  );
}
