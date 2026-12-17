import type {
  guidelineJobs,
  secondOpinionReports,
} from "~/lib/database/schema";
import type { ReportPdfState } from "~/lib/report-pdf/state";
import type {
  RunAllChildState,
  SecondOpinionFailureCategory,
} from "./run-all-outcome";
import { resolveSecondOpinionFailureCategory } from "./run-all-outcome";

export type AnalysisStatus =
  | "not_started"
  | "queued"
  | "processing"
  | "pending"
  | "completed"
  | "failed";

type SecondOpinionJob = typeof guidelineJobs.$inferSelect;
type SecondOpinionReport = typeof secondOpinionReports.$inferSelect;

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
  if (input.status !== "failed" && input.status !== "partial_failed") {
    return null;
  }
  return input.lastError === "no_recommendations"
    ? input.noRecommendations
    : input.serviceFailureMessage;
}

export function resolveRunAllTerminalPresentation(input: {
  state: Extract<RunAllChildState, { phase: "terminal" }>;
  tool: string;
  completed: string;
  failed: string;
  notApplicable: string;
  guidelineUnavailable: string;
}): { label: string; status: "completed" | "canceled" | "failed" } {
  if (input.state.outcome === "completed") {
    return { label: input.completed, status: "completed" };
  }
  const expectedDependency =
    input.state.outcome === "dependency_unavailable" &&
    input.state.code === "prerequisite_not_applicable";
  if (input.state.outcome === "not_applicable" || expectedDependency) {
    return {
      label:
        expectedDependency && input.tool !== "guidelineAnalysis"
          ? input.guidelineUnavailable
          : input.notApplicable,
      status: "canceled",
    };
  }
  return { label: input.failed, status: "failed" };
}

export function resolveRunAllActivePresentation(
  status: string,
  pdfState: ReportPdfState | undefined,
  stages: Record<"queued" | "analyzing" | "completed", { title: string }>,
  pdf: { generatingPdf: string; pdfUnavailable: string },
) {
  if (pdfState) {
    return {
      status: "completed" as const,
      label: stages.completed.title,
      pdfLabel:
        pdfState === "generating"
          ? pdf.generatingPdf
          : pdfState === "failed"
            ? pdf.pdfUnavailable
            : undefined,
      pulse: false,
    };
  }
  const processing = ["dispatching", "running", "retrying"].includes(status);
  return {
    status: processing ? ("processing" as const) : ("queued" as const),
    label: processing ? stages.analyzing.title : stages.queued.title,
    pulse: true,
  };
}

export function resolveSecondOpinionFailureMessage(
  category: SecondOpinionFailureCategory | null,
  copy: {
    incomplete: string;
    missingSections: string;
    diagnosticReview: string;
    treatmentReview: string;
    actionSections: string;
    invalid: string;
  },
): string | undefined {
  if (!category) return undefined;
  return {
    incomplete: copy.incomplete,
    missing_sections: copy.missingSections,
    diagnostic_review: copy.diagnosticReview,
    treatment_review: copy.treatmentReview,
    action_sections: copy.actionSections,
    invalid: copy.invalid,
  }[category];
}

export function resolveSecondOpinionFailureMessageFromState(
  state: RunAllChildState | null,
  copy: Parameters<typeof resolveSecondOpinionFailureMessage>[1],
): string | undefined {
  const category =
    state?.phase === "terminal" && state.outcome === "failed"
      ? resolveSecondOpinionFailureCategory(state.code)
      : null;
  return resolveSecondOpinionFailureMessage(category, copy);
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

export function getRunAllBlockedLabel(
  status: string,
  items: ReadonlyArray<{ tool: string; status: string }>,
  input: string,
  pending: string,
) {
  const reviewRoot = items.some(
    (item) =>
      item.status === "review_required" &&
      ["guidelineRecommendation", "guidelineAnalysis"].includes(item.tool),
  );
  return status === "review_required" || reviewRoot ? input : pending;
}

export function resolveRunAllReviewStatus(
  review:
    | { items: ReadonlyArray<{ tool: string; status: string }> }
    | undefined,
  tool: string,
  updatedAt: string | null,
  input: string,
  pending: string,
) {
  const item = review?.items.find((item) => item.tool === tool);
  if (!item || !["review_required", "blocked"].includes(item.status))
    return null;
  return {
    label: getRunAllBlockedLabel(
      item.status,
      review?.items ?? [],
      input,
      pending,
    ),
    status: "pending" as const,
    updatedAt,
    pulse: false,
  };
}
