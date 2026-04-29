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

export type SecondOpinionStatus = {
  state: AnalysisStatus;
  updatedAt: string | null;
};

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
