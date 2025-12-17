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

export type SecondOpinionProgressCardProps = {
  job: GuidelineJobView;
  guidelineId: string;
};

/**
 * Calculate progress percentage based on current stage
 * 3-stage model: Loading Analysis (40%) → Generating Opinion (75%) → Complete (100%)
 */
function calculateProgress(stage: string | null, status: string): number {
  if (status === "completed") return 100;
  if (status === "failed") return 0;
  if (status === "queued") return 0;

  // 3-stage mapping for second opinion
  switch (stage) {
    case "initializing":
    case "loading_analysis":
      return 40; // Stage 1: Loading Analysis
    case "generating_opinion":
      return 75; // Stage 2: Generating Opinion
    case "completed":
      return 100; // Stage 3: Complete
    default:
      return 5; // Processing but unknown stage
  }
}

/**
 * Get current stage number (1, 2, or 3)
 */
function getCurrentStageNumber(stage: string | null, status: string): number {
  if (status === "completed") return 3;
  if (status === "queued") return 0;

  switch (stage) {
    case "initializing":
    case "loading_analysis":
      return 1; // Loading Analysis
    case "generating_opinion":
      return 2; // Generating Opinion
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
    ReturnType<typeof useTranslations>["dashboard"]["secondOpinionPage"]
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

  // Map stages to 3-stage model
  switch (stage) {
    case "initializing":
    case "loading_analysis":
      return t?.stages.loadingAnalysis.title ?? "Loading Analysis";
    case "generating_opinion":
      return t?.stages.generatingOpinion.title ?? "Generating Opinion";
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
    ReturnType<typeof useTranslations>["dashboard"]["secondOpinionPage"]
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
      t?.stages.completed.description ?? "Your second opinion report is ready."
    );
  }
  if (status === "queued") {
    return (
      t?.stages.queued.description ??
      "Your second opinion analysis will start shortly..."
    );
  }

  // Time-based warnings for long-running jobs (second opinions take longer)
  if (elapsed > 180000) {
    // >3 minutes
    return t?.canLeave ?? "Still processing. You can safely leave this page.";
  }
  if (elapsed > 120000) {
    // >2 minutes
    return (
      t?.takingLonger ?? "This is taking longer than usual. Please wait..."
    );
  }

  // Stage-specific messages
  switch (stage) {
    case "initializing":
    case "loading_analysis":
      return (
        t?.stages.loadingAnalysis.description ??
        "Loading guideline analysis and patient context..."
      );
    case "generating_opinion":
      return (
        t?.stages.generatingOpinion.description ??
        "Analyzing care plan and generating independent clinical assessment..."
      );
    case "completed":
      return (
        t?.stages.completed.description ??
        "Your second opinion report is ready."
      );
    default:
      return t?.estimatedTime ?? "This typically takes 1-2 minutes.";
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

export function SecondOpinionProgressCard({
  job,
  guidelineId,
}: SecondOpinionProgressCardProps) {
  const translations = useTranslations();
  const t = translations.dashboard.secondOpinionPage?.progress;
  const elapsed = Date.now() - new Date(job.queuedAt).getTime();

  const percentage = calculateProgress(job.currentStage, job.status);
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
            {t?.title ?? "Second Opinion Analysis"}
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
              t?.progressAriaLabel ??
              translations.common.a11y.secondOpinionAnalysisProgress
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
        {job.status === "processing" && elapsed < 120000 && (
          <p className="text-muted-foreground text-xs">
            {t?.estimatedTime ?? "This typically takes 1-2 minutes."}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
