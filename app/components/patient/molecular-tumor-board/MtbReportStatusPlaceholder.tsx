import { RefreshCwIcon, SparklesIcon } from "lucide-react";

import { Button } from "~/components/ui/button";

type MtbTaskStatus = "queued" | "processing" | "failed" | "completed";

export function MtbReportStatusPlaceholder({
  status,
  processingHint,
  queuedHint,
  failedHint,
  emptyReportHint,
  retryLabel,
  isRetrying,
  onRetry,
}: {
  status: MtbTaskStatus;
  processingHint: string;
  queuedHint: string;
  failedHint: string;
  emptyReportHint: string;
  retryLabel: string;
  isRetrying: boolean;
  onRetry?: () => void;
}) {
  return (
    <div
      className="flex h-full flex-col items-center justify-center p-12 text-center text-muted-foreground print:hidden"
      role="status"
      aria-live="polite"
      aria-atomic="true"
    >
      {status === "processing" ? (
        <div className="space-y-3">
          <div className="relative mx-auto flex size-12">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sky-400 opacity-75 motion-reduce:hidden" />
            <span className="relative inline-flex size-12 items-center justify-center rounded-full border border-sky-500/20 bg-sky-500/10">
              <SparklesIcon className="size-6 text-sky-600 dark:text-sky-400" />
            </span>
          </div>
          <p>{processingHint}</p>
        </div>
      ) : status === "queued" ? (
        <p>{queuedHint}</p>
      ) : status === "failed" ? (
        <div className="flex flex-col items-center gap-4">
          <p>{failedHint}</p>
          {onRetry ? (
            <Button
              type="button"
              variant="secondary"
              disabled={isRetrying}
              onClick={onRetry}
            >
              <RefreshCwIcon
                className={`mr-2 size-4 ${isRetrying ? "animate-spin motion-reduce:animate-none" : ""}`}
              />
              {retryLabel}
            </Button>
          ) : null}
        </div>
      ) : (
        <p>{emptyReportHint}</p>
      )}
    </div>
  );
}
