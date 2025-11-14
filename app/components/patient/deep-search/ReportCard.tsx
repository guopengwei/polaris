import { formatDistanceToNowStrict } from "date-fns";
import {
  StatusBadge,
  type StatusBadgeProps,
} from "~/components/ui/status-badge";
import type { DeepSearchReportSummary } from "~/lib/services/deep-search-worker.server";
import { cn } from "~/lib/utils";

type ReportCardProps = {
  report: DeepSearchReportSummary;
  isActive?: boolean;
  onSelect?: (reportId: string) => void;
};

const STATUS_LABELS: Record<string, string> = {
  queued: "Queued",
  processing: "Processing",
  completed: "Completed",
  failed: "Failed",
};

const KNOWN_STATUSES = ["queued", "processing", "completed", "failed"] as const;

export function DeepSearchReportCard({
  report,
  isActive,
  onSelect,
}: ReportCardProps) {
  const completedLabel = report.completedAt
    ? formatDistanceToNowStrict(new Date(report.completedAt), {
        addSuffix: true,
      })
    : "In progress";
  const statusLabel = STATUS_LABELS[report.status] ?? report.status;
  const badgeStatus: StatusBadgeProps["status"] = KNOWN_STATUSES.includes(
    report.status as (typeof KNOWN_STATUSES)[number],
  )
    ? (report.status as StatusBadgeProps["status"])
    : "pending";

  return (
    <button
      type="button"
      onClick={() => onSelect?.(report.id)}
      className={cn(
        "w-full rounded-xl border px-4 py-3 text-left transition-colors",
        "hover:border-primary/70 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
        isActive
          ? "border-primary/80 bg-primary/5"
          : "border-border/60 bg-card",
      )}
      aria-pressed={isActive}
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
      <div className="mt-3 flex items-center justify-between text-muted-foreground text-xs">
        <span>{report.citationCount} citations</span>
        <span>
          {report.status === "completed"
            ? "Report ready"
            : `Round progress ${Math.min(report.totalRounds, 3)} / 3`}
        </span>
      </div>
    </button>
  );
}
