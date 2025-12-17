import { useEffect, useMemo, useState } from "react";

import { Badge } from "~/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Progress } from "~/components/ui/progress";
import { useTranslations } from "~/lib/i18n/context";
import type { GuidelineJobView } from "~/lib/queries/guidelines.server";

export type GuidelineAnalysisProgressCardProps = {
  job: GuidelineJobView;
  guidelineId: string;
};

// Stage-specific progress bands so the bar keeps moving while work is ongoing
const STAGE_PROGRESS_BOUNDS = {
  initializing: { floor: 10, ceiling: 35, expectedMs: 10000 },
  loading_context: { floor: 35, ceiling: 65, expectedMs: 20000 },
  analyzing_compliance: { floor: 65, ceiling: 95, expectedMs: 60000 },
  fallback: { floor: 15, ceiling: 70, expectedMs: 25000 },
} as const;

const STAGE_ORDER = ["initializing", "loading_context", "analyzing_compliance"];

const MAX_PROCESSING_PROGRESS = 99;

type StageKey = Exclude<keyof typeof STAGE_PROGRESS_BOUNDS, "fallback">;

function easeOutCubic(x: number) {
  return 1 - (1 - x) ** 3;
}

function getStageBounds(stage: string | null) {
  if (stage && stage in STAGE_PROGRESS_BOUNDS && stage !== "fallback") {
    return STAGE_PROGRESS_BOUNDS[stage as StageKey];
  }
  return STAGE_PROGRESS_BOUNDS.fallback;
}

/**
 * Calculate progress percentage based on current stage
 * Uses stage bands + elapsed time to avoid large jumps and stagnant bars
 */
function calculateProgress(
  stage: string | null,
  status: string,
  elapsedMs: number,
): number {
  if (status === "completed") return 100;
  if (status === "failed") return 0;
  if (status === "queued") return 0;

  const bounds = getStageBounds(stage);

  // Approximate how long we've spent in the current stage based on ordering
  const stageIndex = STAGE_ORDER.indexOf(stage ?? "");
  const expectedBeforeStage =
    stageIndex > 0
      ? STAGE_ORDER.slice(0, stageIndex).reduce((total, key) => {
          const config =
            STAGE_PROGRESS_BOUNDS[key as keyof typeof STAGE_PROGRESS_BOUNDS];
          return total + (config?.expectedMs ?? 0);
        }, 0)
      : 0;
  const stageElapsedMs = Math.max(0, elapsedMs - expectedBeforeStage);

  const progressThroughStage = Math.min(1, stageElapsedMs / bounds.expectedMs);

  const eased = easeOutCubic(progressThroughStage);
  const interpolated = bounds.floor + (bounds.ceiling - bounds.floor) * eased;

  // Keep a small gap before completion until the server reports completion
  const cap =
    status === "processing" ? MAX_PROCESSING_PROGRESS : bounds.ceiling;

  return Math.min(Math.round(interpolated), cap);
}

/**
 * Get current stage number (1, 2, or 3)
 */
function getCurrentStageNumber(stage: string | null, status: string): number {
  if (status === "completed") return 3;
  if (status === "queued") return 0;

  switch (stage) {
    case "initializing":
    case "loading_context":
      return 1; // Preparing
    case "analyzing_compliance":
      return 2; // Analyzing
    case "completed":
      return 3; // Complete
    default:
      return 1;
  }
}

/**
 * Get user-friendly status message based on current stage
 */
function getStatusMessage(
  stage: string | null,
  status: string,
  t: NonNullable<
    ReturnType<typeof useTranslations>["dashboard"]["guidelines"]
  >["progress"],
): string {
  if (status === "completed") {
    return t?.stages.completed.title ?? "Complete";
  }
  if (status === "failed") {
    return t?.stages.failed.title ?? "Failed";
  }
  if (status === "queued") {
    return t?.stages.queued.title ?? "Queued";
  }

  // Map stages to simplified 3-stage model
  switch (stage) {
    case "initializing":
    case "loading_context":
      return t?.stages.preparing.title ?? "Preparing";
    case "analyzing_compliance":
      return t?.stages.analyzing.title ?? "Analyzing";
    case "completed":
      return t?.stages.completed.title ?? "Complete";
    default:
      return t?.stages.queued.title ?? "Processing";
  }
}

/**
 * Get detailed helper text with time-based warnings
 */
function getHelperText(
  stage: string | null,
  status: string,
  elapsed: number,
  t: NonNullable<
    ReturnType<typeof useTranslations>["dashboard"]["guidelines"]
  >["progress"],
): string {
  if (status === "failed") {
    return (
      t?.errors.generic ??
      "Analysis failed. Please try again or contact support if this continues."
    );
  }
  if (status === "completed") {
    return (
      t?.stages.completed.description ??
      "Your 360-degree strategy report is ready."
    );
  }
  if (status === "queued") {
    return (
      t?.stages.queued.description ?? "Your analysis will start shortly..."
    );
  }

  // Time-based warnings for long-running jobs
  if (elapsed > 120000) {
    // >2 minutes
    return t?.canLeave ?? "Still processing. You can safely leave this page.";
  }
  if (elapsed > 90000) {
    // >90 seconds
    return (
      t?.takingLonger ?? "This is taking longer than usual. Please wait..."
    );
  }

  // Stage-specific messages
  switch (stage) {
    case "initializing":
    case "loading_context":
      return (
        t?.stages.preparing.description ??
        "Loading patient context and medical records..."
      );
    case "analyzing_compliance":
      return (
        t?.stages.analyzing.description ??
        "Comparing care plan against NCCN guidelines..."
      );
    case "completed":
      return (
        t?.stages.completed.description ??
        "Your 360-degree strategy report is ready."
      );
    default:
      return (
        t?.estimatedTime ??
        "This typically takes about 1-2 minutes (~90 seconds)."
      );
  }
}

/**
 * Get badge variant based on job status
 */
function getBadgeVariant(
  status: string,
): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "completed":
      return "default";
    case "failed":
      return "destructive";
    case "processing":
      return "secondary";
    case "queued":
      return "outline";
    default:
      return "secondary";
  }
}

export function GuidelineAnalysisProgressCard({
  job,
  guidelineId,
}: GuidelineAnalysisProgressCardProps) {
  const translations = useTranslations();
  const t = translations.dashboard.guidelines?.progress;
  const [now, setNow] = useState(() => Date.now());
  const startedAt = useMemo(
    () => new Date(job.startedAt ?? job.queuedAt).getTime(),
    [job.startedAt, job.queuedAt],
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const elapsed = Math.max(0, now - startedAt);

  const percentage = calculateProgress(job.currentStage, job.status, elapsed);
  const currentStage = getCurrentStageNumber(job.currentStage, job.status);
  const statusMessage = getStatusMessage(job.currentStage, job.status, t);
  const helperText = getHelperText(job.currentStage, job.status, elapsed, t);

  // Only show retry info after failures (not preemptively)
  const showRetryInfo = job.attempts > 1 && job.status === "failed";

  return (
    <Card className="border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">
            {t?.title ?? "Guideline Analysis"}
          </CardTitle>
          <Badge
            variant={getBadgeVariant(job.status)}
            className={job.status === "processing" ? "animate-pulse" : ""}
          >
            {statusMessage}
          </Badge>
        </div>
        <CardDescription>{guidelineId}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stage indicator */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            {t?.stageLabel ?? "Stage progress"}
          </span>
          <span className="font-medium">{currentStage}/3</span>
        </div>

        {/* Progress bar with accessibility */}
        <div className="space-y-2">
          <Progress
            value={percentage}
            className="h-2"
            aria-label={
              t?.progressAriaLabel ?? translations.common.a11y.analysisProgress
            }
            aria-valuenow={percentage}
            aria-valuemin={0}
            aria-valuemax={100}
          />
          <div className="text-right text-muted-foreground text-xs">
            {percentage}%
          </div>
        </div>

        {/* Status message */}
        <div className="space-y-1" aria-live="polite" aria-atomic="true">
          <p className="text-sm">{helperText}</p>
          {showRetryInfo && (
            <p className="text-muted-foreground text-xs">
              {(() => {
                const template =
                  t?.retryAttemptTemplate ?? "Retry attempt {current} of {max}";
                return template
                  .replace("{current}", String(job.attempts))
                  .replace("{max}", String(job.maxAttempts));
              })()}
            </p>
          )}
        </div>

        {/* Show estimated time for processing jobs */}
        {job.status === "processing" && elapsed < 90000 && (
          <p className="text-muted-foreground text-xs">
            {t?.estimatedTime ??
              "This typically takes about 1-2 minutes (~90 seconds)."}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
