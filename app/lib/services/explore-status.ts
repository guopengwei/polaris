import type {
  guidelineJobs,
  secondOpinionReports,
} from "~/lib/database/schema";

export type AnalysisStatus =
  | "not_started"
  | "queued"
  | "processing"
  | "pending"
  | "completed"
  | "failed";

type SecondOpinionJob = typeof guidelineJobs.$inferSelect;
type SecondOpinionReport = typeof secondOpinionReports.$inferSelect;

const COMPLETED_RUN_ALL_CHILD_REASONS = new Set([
  "cached_result_reused",
  "existing_job_reused",
  "guideline_recommendation_cached",
  "guideline_recommendation_reused",
  "molecular_tumor_board_cached",
  "molecular_tumor_board_reused",
  "trial_matching_reused",
]);

export type SecondOpinionStatus = {
  state: AnalysisStatus;
  updatedAt: string | null;
};

export type RunAllFailureFeedback = {
  level: "error" | "warning";
  message: string;
};

type RunAllToastCopy = {
  started: string;
  failed: string;
  noRecommendations: string;
  paymentRequired: string;
};

export function buildRunAllServiceFailureMessage(
  failed: string,
  pleaseTryAgain: string,
): string {
  return [failed, pleaseTryAgain].join(" ");
}

export function resolveRunAllActionFailureFeedback(input: {
  error: string;
  copy: RunAllToastCopy;
  serviceFailureMessage: string;
  allFailedMessage?: string;
}): RunAllFailureFeedback {
  if (input.error === "active_run_exists") {
    return { level: "warning", message: input.copy.started };
  }
  if (input.error === "no_recommendations") {
    return { level: "error", message: input.copy.noRecommendations };
  }
  if (input.error === "payment_required") {
    return { level: "error", message: input.copy.paymentRequired };
  }
  return {
    level: "error",
    message: input.allFailedMessage ?? input.serviceFailureMessage,
  };
}

export function resolveRunAllTerminalFailureMessage(input: {
  status: string | null | undefined;
  lastError: string | null | undefined;
  noRecommendations: string;
  serviceFailureMessage: string;
}): string | null {
  if (input.status !== "failed") return null;
  return input.lastError === "no_recommendations"
    ? input.noRecommendations
    : input.serviceFailureMessage;
}

export function resolveRunAllTerminalChildStatus(
  child: { status: string; lastError?: string | null },
  runStatus: string | null | undefined,
): "completed" | "failed" | null {
  if (child.status === "completed") return "completed";
  if (child.status === "skipped") {
    const completed =
      runStatus === "completed" ||
      COMPLETED_RUN_ALL_CHILD_REASONS.has(child.lastError ?? "");
    return completed ? "completed" : "failed";
  }
  return child.status === "failed" || child.status === "canceled"
    ? "failed"
    : null;
}

export function toIsoString(value: Date | string | number | null | undefined) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
}

export function resolveUpdatedAt(
  ...values: Array<Date | string | number | null | undefined>
) {
  for (const value of values) {
    const resolved = toIsoString(value);
    if (resolved) return resolved;
  }
  return null;
}

export function resolveSecondOpinionStatus(
  job: SecondOpinionJob | null,
  report: SecondOpinionReport | null,
): SecondOpinionStatus {
  const reportUpdatedAt = resolveUpdatedAt(
    report?.updatedAt,
    report?.generatedAt,
  );
  const reportUpdatedMs = reportUpdatedAt ? Date.parse(reportUpdatedAt) : 0;
  const jobQueuedMs = job?.queuedAt ? job.queuedAt.getTime() : 0;
  const reportCompletedAfterJob =
    job &&
    job.status !== "completed" &&
    report?.status === "completed" &&
    reportUpdatedMs >= jobQueuedMs;

  if (reportCompletedAfterJob) {
    return {
      state: "completed",
      updatedAt: reportUpdatedAt,
    };
  }

  if (job && job.status !== "completed") {
    return {
      state: job.status as AnalysisStatus,
      updatedAt: resolveUpdatedAt(job.startedAt, job.queuedAt, job.updatedAt),
    };
  }

  if (report) {
    return {
      state: report.status as AnalysisStatus,
      updatedAt: resolveUpdatedAt(report.updatedAt, report.generatedAt),
    };
  }

  if (job) {
    return {
      state: job.status as AnalysisStatus,
      updatedAt: resolveUpdatedAt(
        job.completedAt,
        job.startedAt,
        job.queuedAt,
        job.updatedAt,
      ),
    };
  }

  return {
    state: "not_started",
    updatedAt: null,
  };
}
