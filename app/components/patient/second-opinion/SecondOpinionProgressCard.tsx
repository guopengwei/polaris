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
import { formatTranslation } from "~/lib/i18n/format";
import type { SecondOpinionJobView } from "~/lib/queries/second-opinion.server";

export type SecondOpinionProgressCardProps = {
  job: SecondOpinionJobView;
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

function resolveEffectiveStatus(
  job: SecondOpinionJobView,
): SecondOpinionJobView["status"] {
  if (job.status !== "queued") return job.status;
  if (job.completedAt) return "completed";
  if (job.startedAt || job.currentStage) return "processing";
  return "queued";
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
    return t.stages.completed.title;
  }
  if (status === "failed") {
    return t.stages.failed.title;
  }
  if (status === "queued") {
    return t.stages.queued.title;
  }

  // Map stages to 3-stage model
  switch (stage) {
    case "initializing":
    case "loading_analysis":
      return t.stages.loadingAnalysis.title;
    case "generating_opinion":
      return t.stages.generatingOpinion.title;
    case "completed":
      return t.stages.completed.title;
    default:
      return t.stages.queued.title;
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
    return t.errors.generic;
  }
  if (status === "completed") {
    return t.stages.completed.description;
  }
  if (status === "queued") {
    return t.stages.queued.description;
  }

  // Time-based warnings for long-running jobs (second opinions take longer)
  if (elapsed > 180000) {
    // >3 minutes
    return t.canLeave;
  }
  if (elapsed > 120000) {
    // >2 minutes
    return t.takingLonger;
  }

  // Stage-specific messages
  switch (stage) {
    case "initializing":
    case "loading_analysis":
      return t.stages.loadingAnalysis.description;
    case "generating_opinion":
      return t.stages.generatingOpinion.description;
    case "completed":
      return t.stages.completed.description;
    default:
      return t.estimatedTime;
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
  const t = translations.dashboard.secondOpinionPage.progress;
  const elapsed = Date.now() - new Date(job.queuedAt).getTime();
  const effectiveStatus = resolveEffectiveStatus(job);

  const percentage = calculateProgress(job.currentStage, effectiveStatus);
  const currentStage = getCurrentStageNumber(job.currentStage, effectiveStatus);
  const statusMessage = getStatusMessage(job.currentStage, effectiveStatus, t);
  const helperText = getHelperText(
    job.currentStage,
    effectiveStatus,
    elapsed,
    t,
  );

  // Only show retry info after failures (not preemptively)
  const showRetryInfo = job.attempts > 1 && effectiveStatus === "failed";

  return (
    <Card
      mobilePresentation="card"
      className="border-blue-200 bg-info/5 dark:border-blue-900 dark:bg-blue-950"
    >
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">{t.title}</CardTitle>
          <Badge
            variant={getBadgeVariant(effectiveStatus)}
            className={
              effectiveStatus === "processing"
                ? "animate-pulse motion-reduce:animate-none"
                : ""
            }
          >
            {statusMessage}
          </Badge>
        </div>
        <CardDescription>{guidelineId}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Stage indicator */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{t.stageLabel}</span>
          <span className="font-medium">
            {formatTranslation(t.stageCounterTemplate, {
              current: currentStage,
              total: 3,
            })}
          </span>
        </div>

        {/* Progress bar with accessibility */}
        <div className="space-y-2">
          <Progress
            value={percentage}
            className="h-2"
            aria-label={t.progressAriaLabel}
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
              {t.retryAttemptTemplate
                .replace("{current}", String(job.attempts))
                .replace("{max}", String(job.maxAttempts))}
            </p>
          )}
        </div>

        {/* Show estimated time for processing jobs */}
        {effectiveStatus === "processing" && elapsed < 120000 && (
          <p className="text-muted-foreground text-xs">{t.estimatedTime}</p>
        )}
      </CardContent>
    </Card>
  );
}
