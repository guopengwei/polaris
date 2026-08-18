import type { GuidelineAnalysisAudience } from "@workers/guideline/types";
import { getRuntimeEnv } from "@workers/shared/bindings";
import {
  isLlmJobRuntimeV2GuidelineEnabled,
  isLlmJobRuntimeV2MtbEnabled,
  isLlmJobRuntimeV2SecondOpinionEnabled,
  isLlmJobRuntimeV2TrialMatcherEnabled,
} from "@workers/shared/llm-jobs/flags";
import { safeParseObject } from "@workers/shared/llm-jobs/utils";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { resolveAnalysisReportCompatibility } from "~/lib/analysis-report/versioning";
import { db } from "~/lib/database/db.server";
import {
  guidelineJobs,
  llmJobs,
  secondOpinionReports,
  trialMatchingJobs,
  trialSearchPdfs,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  isActiveOrPendingLlmJobStatus,
  isTerminalLlmJobViewStatus,
} from "~/lib/llm-jobs/view";
import {
  fetchGuidelineJobs,
  type GuidelineJobView,
} from "~/lib/queries/guidelines.server";
import {
  fetchSecondOpinionJobs,
  type SecondOpinionJobView,
} from "~/lib/queries/second-opinion.server";
import {
  type AnalysisStatus,
  resolveSecondOpinionStatus,
  resolveUpdatedAt,
} from "~/lib/services/explore-status";
import {
  listMolecularTumorBoardTasks,
  MOLECULAR_TUMOR_BOARD_TASK_TYPE,
  type MolecularTumorBoardTaskSummary,
} from "~/lib/services/molecular-tumor-board.server";
import { getPatientGuidelineStatus } from "~/lib/services/patient-dashboard.server";
import {
  getLatestTrialMatchingJob,
  type TrialMatchingJobSummary,
} from "~/lib/services/trial-matching.worker.server";

type GuidelinePollingFilters = {
  language?: LanguageCode;
  audience?: GuidelineAnalysisAudience;
};

type CanonicalStatus = NonNullable<(typeof llmJobs.$inferSelect)["status"]>;

type CanonicalJobRow = {
  id: string;
  worker: string;
  jobType: string;
  status: CanonicalStatus;
  phase: string;
  attempt: number;
  maxAttempts: number;
  lastError: string | null;
  traceId: string | null;
  payload: string | null;
  queuedAt: Date;
  claimedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  promptVersion: number;
  schemaVersion: number;
};

export type LlmJobPollingFlags = {
  guideline: boolean;
  secondOpinion: boolean;
  trialMatcher: boolean;
  molecularTumorBoard: boolean;
};

export type SecondOpinionPollingSnapshot = {
  state: AnalysisStatus;
  updatedAt: string | null;
  jobId: string | null;
  reportId: string | null;
};

export type MolecularTumorBoardPollingTask = Pick<
  MolecularTumorBoardTaskSummary,
  "taskId" | "status" | "queuedAt" | "startedAt" | "completedAt" | "updatedAt"
>;

export function getLlmJobPollingFlags(): LlmJobPollingFlags {
  const env = getRuntimeEnv();
  return {
    guideline: isLlmJobRuntimeV2GuidelineEnabled(
      env as { readonly LLM_JOB_RUNTIME_V2_GUIDELINE?: string | boolean },
    ),
    secondOpinion: isLlmJobRuntimeV2SecondOpinionEnabled(
      env as {
        readonly LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string | boolean;
      },
    ),
    trialMatcher: isLlmJobRuntimeV2TrialMatcherEnabled(
      env as { readonly LLM_JOB_RUNTIME_V2_TRIAL_MATCHER?: string | boolean },
    ),
    molecularTumorBoard: isLlmJobRuntimeV2MtbEnabled(
      env as { readonly LLM_JOB_RUNTIME_V2_MTB?: string | boolean },
    ),
  };
}

export function isPendingPollingStatus(status: string | null | undefined) {
  return isActiveOrPendingLlmJobStatus(status);
}

export async function fetchGuidelinePollingJobs(
  patientId: string,
  filters: GuidelinePollingFilters = {},
): Promise<GuidelineJobView[]> {
  const legacyJobs = await fetchGuidelineJobs(patientId, filters);
  if (!getLlmJobPollingFlags().guideline) {
    return legacyJobs;
  }

  const canonicalRows = await selectCanonicalJobs({
    patientId,
    worker: "guideline",
    jobTypes: ["analysis", "recommendation"],
  });
  const audience = filters.audience ?? "patient";
  const filteredCanonical = canonicalRows.filter((row) => {
    const payload = safeParseObject(row.payload);
    return (
      matchesLanguage(payload, filters.language) &&
      (asString(payload?.audience) ?? "patient") === audience
    );
  });
  if (filteredCanonical.length === 0) {
    return legacyJobs;
  }

  const legacyById = new Map(legacyJobs.map((job) => [job.id, job]));
  const canonicalIds = new Set<string>();

  const merged: GuidelineJobView[] = filteredCanonical.map((row) => {
    canonicalIds.add(row.id);
    const legacy = legacyById.get(row.id);
    const payload = safeParseObject(row.payload);
    const canonicalStatus = normalizeLegacyCompatibleStatus(row.status);
    const preferLegacy = shouldPreferFreshTerminalStatus(
      legacy?.status,
      canonicalStatus,
      row.queuedAt,
      legacy?.completedAt,
    );
    const status = preferLegacy && legacy ? legacy.status : canonicalStatus;

    return {
      id: row.id,
      type: row.jobType === "recommendation" ? "recommendation" : "analysis",
      guidelineId: legacy?.guidelineId ?? asString(payload?.guidelineId),
      audience:
        legacy?.audience ??
        (asString(payload?.audience) === "caregiver" ? "caregiver" : "patient"),
      contextHash: legacy?.contextHash ?? asString(payload?.contextHash),
      questionHash: legacy?.questionHash ?? asString(payload?.questionHash),
      language: legacy?.language ?? asString(payload?.language) ?? null,
      status,
      currentStage:
        preferLegacy && legacy
          ? legacy.currentStage
          : (legacy?.currentStage ??
            (status === "completed" ? "completed" : null)),
      attempts: preferLegacy && legacy ? legacy.attempts : row.attempt,
      maxAttempts:
        preferLegacy && legacy ? legacy.maxAttempts : row.maxAttempts,
      lastError:
        preferLegacy && legacy
          ? legacy.lastError
          : (row.lastError ?? legacy?.lastError ?? null),
      payload: legacy?.payload ?? payload,
      result: legacy?.result ?? null,
      queuedAt:
        (preferLegacy && legacy
          ? legacy.queuedAt
          : toIsoString(row.queuedAt)) ??
        legacy?.queuedAt ??
        new Date().toISOString(),
      startedAt:
        preferLegacy && legacy
          ? legacy.startedAt
          : (toIsoString(row.claimedAt) ?? legacy?.startedAt ?? null),
      completedAt:
        preferLegacy && legacy
          ? legacy.completedAt
          : (toIsoString(row.completedAt) ?? legacy?.completedAt ?? null),
    };
  });

  for (const legacy of legacyJobs) {
    if (!canonicalIds.has(legacy.id)) {
      merged.push(legacy);
    }
  }

  return sortByQueuedAtDesc(merged).slice(0, 25);
}

export async function fetchSecondOpinionPollingJobs(
  patientId: string,
  filters: { language?: LanguageCode; includeCandidAssessment?: boolean } = {},
): Promise<SecondOpinionJobView[]> {
  const legacyJobs = await fetchSecondOpinionJobs(patientId, filters);
  if (!getLlmJobPollingFlags().secondOpinion) {
    return legacyJobs;
  }

  const canonicalRows = await selectCanonicalJobs({
    patientId,
    worker: "second-opinion",
    jobTypes: ["second-opinion"],
  });
  const filteredCanonical = canonicalRows.filter((row) =>
    matchesLanguage(safeParseObject(row.payload), filters.language),
  );
  if (filteredCanonical.length === 0) {
    return legacyJobs;
  }

  const legacyById = new Map(legacyJobs.map((job) => [job.id, job]));
  const canonicalIds = new Set<string>();

  const merged: SecondOpinionJobView[] = filteredCanonical.map((row) => {
    canonicalIds.add(row.id);
    const legacy = legacyById.get(row.id);
    const payload = safeParseObject(row.payload);
    const canonicalStatus = normalizeLegacyCompatibleStatus(row.status);
    const preferLegacy = shouldPreferFreshTerminalStatus(
      legacy?.status,
      canonicalStatus,
      row.queuedAt,
      legacy?.completedAt,
    );
    const status = preferLegacy && legacy ? legacy.status : canonicalStatus;

    return {
      id: row.id,
      guidelineId: legacy?.guidelineId ?? asString(payload?.guidelineId),
      contextHash: legacy?.contextHash ?? asString(payload?.contextHash),
      questionHash: legacy?.questionHash ?? asString(payload?.questionHash),
      language: legacy?.language ?? asString(payload?.language) ?? null,
      status,
      currentStage:
        preferLegacy && legacy
          ? legacy.currentStage
          : (legacy?.currentStage ??
            (status === "completed" ? "completed" : null)),
      attempts: preferLegacy && legacy ? legacy.attempts : row.attempt,
      maxAttempts:
        preferLegacy && legacy ? legacy.maxAttempts : row.maxAttempts,
      lastError:
        preferLegacy && legacy
          ? legacy.lastError
          : (row.lastError ?? legacy?.lastError ?? null),
      payload: legacy?.payload ?? payload,
      result: legacy?.result ?? null,
      queuedAt:
        (preferLegacy && legacy
          ? legacy.queuedAt
          : toIsoString(row.queuedAt)) ??
        legacy?.queuedAt ??
        new Date().toISOString(),
      startedAt:
        preferLegacy && legacy
          ? legacy.startedAt
          : (toIsoString(row.claimedAt) ?? legacy?.startedAt ?? null),
      completedAt:
        preferLegacy && legacy
          ? legacy.completedAt
          : (toIsoString(row.completedAt) ?? legacy?.completedAt ?? null),
    };
  });

  for (const legacy of legacyJobs) {
    if (!canonicalIds.has(legacy.id)) {
      merged.push(legacy);
    }
  }

  return sortByQueuedAtDesc(merged).slice(0, 25);
}

export async function getGuidelinePollingStatus(
  patientId: string,
  language?: LanguageCode,
  audience: GuidelineAnalysisAudience = "patient",
) {
  const legacyStatus = await getPatientGuidelineStatus(
    patientId,
    language,
    audience,
  );
  if (!getLlmJobPollingFlags().guideline) {
    return legacyStatus;
  }

  const canonicalRows = await selectCanonicalJobs({
    patientId,
    worker: "guideline",
    jobTypes: ["analysis"],
    limit: 10,
  });
  const canonical = canonicalRows.find((row) => {
    const payload = safeParseObject(row.payload);
    return (
      matchesLanguage(payload, language) &&
      (asString(payload?.audience) ?? "patient") === audience
    );
  });
  if (!canonical) {
    return legacyStatus;
  }

  const canonicalState = toAnalysisStatus(canonical.status);
  if (
    shouldPreferFreshTerminalStatus(
      legacyStatus.state,
      canonicalState,
      canonical.queuedAt,
      legacyStatus.updatedAt,
    )
  ) {
    return legacyStatus;
  }

  const payload = safeParseObject(canonical.payload);
  return {
    state: canonicalState,
    guidelineId: asString(payload?.guidelineId) ?? legacyStatus.guidelineId,
    updatedAt:
      resolveUpdatedAt(
        canonical.completedAt,
        canonical.updatedAt,
        canonical.claimedAt,
        canonical.queuedAt,
      ) ?? legacyStatus.updatedAt,
  };
}

export async function getSecondOpinionPollingSnapshot(
  patientId: string,
  language: LanguageCode,
): Promise<SecondOpinionPollingSnapshot> {
  const [latestLegacyJob, latestSecondOpinionReport] = await Promise.all([
    db.query.guidelineJobs.findFirst({
      where: and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.type, "second-opinion"),
        eq(
          sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      ),
      orderBy: (job, { desc: orderDesc }) => [orderDesc(job.queuedAt)],
    }),
    db.query.secondOpinionReports.findFirst({
      where: and(
        eq(secondOpinionReports.patientId, patientId),
        eq(
          sql<string>`coalesce(${secondOpinionReports.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      ),
      orderBy: (report, { desc: orderDesc }) => [orderDesc(report.generatedAt)],
    }),
  ]);

  const legacyStatus = resolveSecondOpinionStatus(
    latestLegacyJob ?? null,
    latestSecondOpinionReport ?? null,
  );
  if (!getLlmJobPollingFlags().secondOpinion) {
    return {
      ...legacyStatus,
      jobId: latestLegacyJob?.id ?? null,
      reportId: latestSecondOpinionReport?.id ?? null,
    };
  }

  const canonicalRows = await selectCanonicalJobs({
    patientId,
    worker: "second-opinion",
    jobTypes: ["second-opinion"],
    limit: 10,
  });
  const canonical = canonicalRows.find((row) =>
    matchesLanguage(safeParseObject(row.payload), language),
  );
  if (!canonical) {
    return {
      ...legacyStatus,
      jobId: latestLegacyJob?.id ?? null,
      reportId: latestSecondOpinionReport?.id ?? null,
    };
  }

  const canonicalState = toAnalysisStatus(canonical.status);
  if (
    shouldPreferFreshTerminalStatus(
      legacyStatus.state,
      canonicalState,
      canonical.queuedAt,
      legacyStatus.updatedAt,
    )
  ) {
    return {
      ...legacyStatus,
      jobId: latestLegacyJob?.id ?? canonical.id,
      reportId: latestSecondOpinionReport?.id ?? null,
    };
  }

  return {
    state: canonicalState,
    updatedAt:
      resolveUpdatedAt(
        canonical.completedAt,
        canonical.updatedAt,
        canonical.claimedAt,
        canonical.queuedAt,
      ) ?? legacyStatus.updatedAt,
    jobId: canonical.id,
    reportId: latestSecondOpinionReport?.id ?? null,
  };
}

export async function getLatestTrialMatchingPollingJob(
  patientId: string,
): Promise<TrialMatchingJobSummary | null> {
  const legacyJob = await getLatestTrialMatchingJob(patientId);
  if (!getLlmJobPollingFlags().trialMatcher) {
    return legacyJob;
  }

  const canonicalRows = await selectCanonicalJobs({
    patientId,
    worker: "trial-matcher",
    jobTypes: ["trial-matching"],
    limit: 10,
  });
  const canonical = canonicalRows[0];
  if (!canonical) {
    return legacyJob;
  }

  if (legacyJob && legacyJob.id === canonical.id) {
    return mergeTrialSummaryWithCanonical(legacyJob, canonical);
  }

  const canonicalLegacyJob = await loadTrialSummaryById(canonical.id);
  if (canonicalLegacyJob) {
    return mergeTrialSummaryWithCanonical(canonicalLegacyJob, canonical);
  }

  if (legacyJob && !isCanonicalNewerThanSummary(canonical, legacyJob)) {
    return legacyJob;
  }

  return buildCanonicalOnlyTrialSummary(canonical);
}

export async function getLatestMolecularTumorBoardPollingTask(
  patientId: string,
): Promise<MolecularTumorBoardPollingTask | null> {
  const legacyTasks = await listMolecularTumorBoardTasks(patientId, {
    limit: 5,
  });
  const legacyLatest = pickMolecularPollingTask(legacyTasks[0] ?? null);
  if (!getLlmJobPollingFlags().molecularTumorBoard) {
    return legacyLatest;
  }

  const canonicalRows = await selectCanonicalJobs({
    patientId,
    worker: "molecular-tumor-board",
    jobTypes: [MOLECULAR_TUMOR_BOARD_TASK_TYPE],
    limit: 10,
  });
  const canonical = canonicalRows[0];
  if (!canonical) {
    return legacyLatest;
  }

  const legacyMatch = legacyTasks.find((task) => task.taskId === canonical.id);
  const canonicalTask = mergeMolecularTaskWithCanonical(
    pickMolecularPollingTask(legacyMatch ?? null),
    canonical,
  );

  if (
    !legacyMatch &&
    legacyLatest &&
    !isCanonicalNewerThanTask(canonical, legacyLatest)
  ) {
    return legacyLatest;
  }

  return canonicalTask;
}

async function selectCanonicalJobs(input: {
  patientId: string;
  worker: string;
  jobTypes?: readonly string[];
  limit?: number;
}): Promise<CanonicalJobRow[]> {
  const patientWorkerFilter = and(
    eq(llmJobs.patientId, input.patientId),
    eq(llmJobs.worker, input.worker),
  );
  const whereClause =
    input.jobTypes && input.jobTypes.length > 0
      ? and(patientWorkerFilter, inArray(llmJobs.jobType, [...input.jobTypes]))
      : patientWorkerFilter;

  return db
    .select({
      id: llmJobs.id,
      worker: llmJobs.worker,
      jobType: llmJobs.jobType,
      status: llmJobs.status,
      phase: llmJobs.phase,
      attempt: llmJobs.attempt,
      maxAttempts: llmJobs.maxAttempts,
      lastError: llmJobs.lastError,
      traceId: llmJobs.traceId,
      payload: llmJobs.payload,
      queuedAt: llmJobs.queuedAt,
      claimedAt: llmJobs.claimedAt,
      completedAt: llmJobs.completedAt,
      createdAt: llmJobs.createdAt,
      updatedAt: llmJobs.updatedAt,
      promptVersion: llmJobs.promptVersion,
      schemaVersion: llmJobs.schemaVersion,
    })
    .from(llmJobs)
    .where(whereClause)
    .orderBy(desc(llmJobs.queuedAt), desc(llmJobs.createdAt))
    .limit(input.limit ?? 50);
}

async function loadTrialSummaryById(
  jobId: string,
): Promise<TrialMatchingJobSummary | null> {
  const job = await db.query.trialMatchingJobs.findFirst({
    where: eq(trialMatchingJobs.id, jobId),
  });
  if (!job) {
    return null;
  }

  const trialSearchPdf = await db.query.trialSearchPdfs.findFirst({
    where: and(
      eq(trialSearchPdfs.patientId, job.patientId),
      eq(trialSearchPdfs.contextHash, job.contextHash),
      eq(trialSearchPdfs.promptVersion, job.promptVersion),
      eq(trialSearchPdfs.schemaVersion, job.schemaVersion),
    ),
    orderBy: (table, { desc: orderDesc }) => [orderDesc(table.createdAt)],
  });

  return {
    id: job.id,
    status: job.status,
    trialSearchPdfKey: trialSearchPdf?.pdfKey ?? null,
    traceId: job.traceId ?? null,
    snapshotId: job.snapshotId ?? null,
    contextHash: job.contextHash,
    assessmentLimit: job.assessmentLimit,
    matchCount: job.matchCount,
    liveMatchCount: job.matchCount,
    lastError: job.lastError ?? null,
    queuedAt: toIsoString(job.queuedAt),
    startedAt: toIsoString(job.startedAt),
    completedAt: toIsoString(job.completedAt),
    updatedAt: toIsoString(job.updatedAt),
    createdAt: toIsoString(job.createdAt),
    attempt: 0,
    ...resolveAnalysisReportCompatibility("trial_matcher", job),
  };
}

function asString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return null;
}

function matchesLanguage(
  payload: Record<string, unknown> | null,
  language?: LanguageCode,
) {
  if (!language) return true;
  const payloadLanguage = asString(payload?.language) ?? DEFAULT_LANGUAGE;
  return payloadLanguage === language;
}

function normalizeLegacyCompatibleStatus(
  status: CanonicalStatus,
): "queued" | "processing" | "completed" | "failed" {
  if (status === "canceled") {
    return "failed";
  }
  return status;
}

function isTerminalPollingStatus(status: string | null | undefined) {
  return isTerminalLlmJobViewStatus(status);
}

function shouldPreferFreshTerminalStatus(
  legacyStatus: string | null | undefined,
  canonicalStatus: string | null | undefined,
  canonicalQueuedAt: Date | string | number | null | undefined,
  ...legacyUpdatedAt: Array<Date | string | number | null | undefined>
) {
  if (!isTerminalPollingStatus(legacyStatus)) return false;
  if (!isPendingPollingStatus(canonicalStatus)) return false;

  const legacyUpdatedMs = Math.max(0, ...legacyUpdatedAt.map(toEpochMs));
  return legacyUpdatedMs > 0 && legacyUpdatedMs >= toEpochMs(canonicalQueuedAt);
}

function toAnalysisStatus(status: CanonicalStatus): AnalysisStatus {
  return normalizeLegacyCompatibleStatus(status);
}

function toTrialStatus(
  status: CanonicalStatus,
): TrialMatchingJobSummary["status"] {
  if (status === "canceled") {
    return "failed";
  }
  return status;
}

function toMolecularStatus(
  status: CanonicalStatus,
): MolecularTumorBoardPollingTask["status"] {
  if (status === "canceled") {
    return "failed";
  }
  return status;
}

function toIsoString(
  value: Date | string | number | null | undefined,
): string | null {
  if (value == null) return null;
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "number") {
    return new Date(value).toISOString();
  }
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
}

function toEpochMs(value: Date | string | number | null | undefined): number {
  if (value == null) return 0;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function sortByQueuedAtDesc<T extends { queuedAt: string }>(rows: T[]): T[] {
  return [...rows].sort(
    (a, b) => toEpochMs(b.queuedAt) - toEpochMs(a.queuedAt),
  );
}

function mergeTrialSummaryWithCanonical(
  summary: TrialMatchingJobSummary,
  canonical: CanonicalJobRow,
): TrialMatchingJobSummary {
  const canonicalStatus = toTrialStatus(canonical.status);
  if (
    shouldPreferFreshTerminalStatus(
      summary.status,
      canonicalStatus,
      canonical.queuedAt,
      summary.completedAt,
      summary.updatedAt,
    )
  ) {
    return summary;
  }

  return {
    ...summary,
    status: canonicalStatus,
    attempt: canonical.attempt,
    traceId: canonical.traceId ?? summary.traceId,
    lastError: canonical.lastError ?? summary.lastError,
    queuedAt: toIsoString(canonical.queuedAt) ?? summary.queuedAt,
    startedAt: toIsoString(canonical.claimedAt) ?? summary.startedAt,
    completedAt: toIsoString(canonical.completedAt) ?? summary.completedAt,
    updatedAt: toIsoString(canonical.updatedAt) ?? summary.updatedAt,
    createdAt: toIsoString(canonical.createdAt) ?? summary.createdAt,
  };
}

function buildCanonicalOnlyTrialSummary(
  canonical: CanonicalJobRow,
): TrialMatchingJobSummary {
  const payload = safeParseObject(canonical.payload);
  return {
    id: canonical.id,
    status: toTrialStatus(canonical.status),
    trialSearchPdfKey: null,
    traceId: canonical.traceId ?? null,
    snapshotId: asString(payload?.snapshotId),
    contextHash: asString(payload?.contextHash) ?? "",
    assessmentLimit: asNumber(payload?.assessmentLimit) ?? 100,
    matchCount: 0,
    liveMatchCount: 0,
    lastError: canonical.lastError ?? null,
    queuedAt: toIsoString(canonical.queuedAt),
    startedAt: toIsoString(canonical.claimedAt),
    completedAt: toIsoString(canonical.completedAt),
    updatedAt: toIsoString(canonical.updatedAt),
    createdAt: toIsoString(canonical.createdAt),
    attempt: canonical.attempt,
    ...resolveAnalysisReportCompatibility("trial_matcher", canonical),
  };
}

function isCanonicalNewerThanSummary(
  canonical: CanonicalJobRow,
  summary: TrialMatchingJobSummary,
) {
  const canonicalMs = Math.max(
    toEpochMs(canonical.updatedAt),
    toEpochMs(canonical.queuedAt),
    toEpochMs(canonical.createdAt),
  );
  const summaryMs = Math.max(
    toEpochMs(summary.updatedAt),
    toEpochMs(summary.completedAt),
    toEpochMs(summary.queuedAt),
    toEpochMs(summary.createdAt),
  );
  return canonicalMs >= summaryMs;
}

function pickMolecularPollingTask(
  task: MolecularTumorBoardTaskSummary | null,
): MolecularTumorBoardPollingTask | null {
  if (!task) return null;
  return {
    taskId: task.taskId,
    status: task.status,
    queuedAt: task.queuedAt,
    startedAt: task.startedAt,
    completedAt: task.completedAt,
    updatedAt: task.updatedAt,
  };
}

function mergeMolecularTaskWithCanonical(
  task: MolecularTumorBoardPollingTask | null,
  canonical: CanonicalJobRow,
): MolecularTumorBoardPollingTask {
  const canonicalStatus = toMolecularStatus(canonical.status);
  if (
    task &&
    shouldPreferFreshTerminalStatus(
      task.status,
      canonicalStatus,
      canonical.queuedAt,
      task.completedAt,
      task.updatedAt,
    )
  ) {
    return task;
  }

  return {
    taskId: canonical.id,
    status: canonicalStatus,
    queuedAt:
      toIsoString(canonical.queuedAt) ??
      task?.queuedAt ??
      new Date().toISOString(),
    startedAt: toIsoString(canonical.claimedAt) ?? task?.startedAt ?? null,
    completedAt:
      toIsoString(canonical.completedAt) ?? task?.completedAt ?? null,
    updatedAt:
      toIsoString(canonical.updatedAt) ??
      task?.updatedAt ??
      new Date().toISOString(),
  };
}

function isCanonicalNewerThanTask(
  canonical: CanonicalJobRow,
  task: MolecularTumorBoardPollingTask,
) {
  const canonicalMs = Math.max(
    toEpochMs(canonical.updatedAt),
    toEpochMs(canonical.queuedAt),
    toEpochMs(canonical.createdAt),
  );
  const taskMs = Math.max(
    toEpochMs(task.updatedAt),
    toEpochMs(task.completedAt),
    toEpochMs(task.queuedAt),
    toEpochMs(task.startedAt),
  );
  return canonicalMs >= taskMs;
}
