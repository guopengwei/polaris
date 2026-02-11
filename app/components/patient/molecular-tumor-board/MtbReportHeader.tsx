import { CopyIcon, PrinterIcon, RefreshCwIcon } from "lucide-react";

import {
  type ReportViewMode,
  ReportViewModeToggle,
} from "~/components/patient/report-view-mode-toggle";
import { Button } from "~/components/ui/button";
import { CardHeader, CardTitle } from "~/components/ui/card";
import { StatusBadge } from "~/components/ui/status-badge";

type MtbTaskStatus = "queued" | "processing" | "failed" | "completed";

export function MtbReportHeader({
  title,
  runCreatedLabel,
  runCreatedAt,
  status,
  statusLabels,
  hasReport,
  copyLabel,
  printLabel,
  refreshLabel,
  onCopy,
  onPrint,
  onRefresh,
  isRefreshing,
  viewMode,
  onViewModeChange,
  showViewModeToggle = true,
}: {
  title: string;
  runCreatedLabel: string;
  runCreatedAt: string;
  status: MtbTaskStatus;
  statusLabels: {
    queued: string;
    processing: string;
    failed: string;
    completed: string;
  };
  hasReport: boolean;
  copyLabel: string;
  printLabel: string;
  refreshLabel: string;
  onCopy: () => void;
  onPrint: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  viewMode: ReportViewMode;
  onViewModeChange: (mode: ReportViewMode) => void;
  showViewModeToggle?: boolean;
}) {
  const statusLabel =
    status === "queued"
      ? statusLabels.queued
      : status === "processing"
        ? statusLabels.processing
        : status === "failed"
          ? statusLabels.failed
          : statusLabels.completed;

  return (
    <CardHeader className="border-b bg-muted/5 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <CardTitle className="text-xl">{title}</CardTitle>
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <span>
              {runCreatedLabel} {runCreatedAt}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge
            status={status}
            pulse={status === "queued" || status === "processing"}
          >
            {statusLabel}
          </StatusBadge>
          {hasReport ? (
            <>
              <Button variant="outline" size="sm" onClick={onCopy}>
                <CopyIcon className="mr-2 size-3.5" aria-hidden />
                {copyLabel}
              </Button>
              <Button variant="outline" size="sm" onClick={onPrint}>
                <PrinterIcon className="mr-2 size-3.5" aria-hidden />
                {printLabel}
              </Button>
            </>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing}
            onClick={onRefresh}
          >
            <RefreshCwIcon
              className={`mr-2 size-3.5 ${isRefreshing ? "animate-spin motion-reduce:animate-none" : ""}`}
              aria-hidden
            />
            {refreshLabel}
          </Button>
        </div>
      </div>
      {hasReport && showViewModeToggle ? (
        <div className="mt-4">
          <ReportViewModeToggle value={viewMode} onChange={onViewModeChange} />
        </div>
      ) : null}
    </CardHeader>
  );
}
