import { eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  guidelineJobs,
  molecularTumorBoardReports,
  type runAllChildJobs,
  type runAllRuns,
  trialMatchingJobs,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  enqueueGuidelineAnalysisJobWithReservedPayment,
  enqueueGuidelineRecommendationJobWithReservedPayment,
} from "./guideline-worker.server";
import {
  startMolecularTumorBoardTask,
  type TumorBoardSources,
} from "./molecular-tumor-board.server";
import {
  type GuidelineSchedulingOutcome,
  resolveGuidelineSchedulingOutcome,
} from "./run-all-outcome";
import { enqueueSecondOpinionJobWithReservedPayment } from "./second-opinion-worker.server";
import { DEFAULT_TRIAL_ASSESSMENT_LIMIT } from "./trial-matching/constants";
import { triggerTrialMatchingJob } from "./trial-matching.worker.server";

export type RunAllTool =
  | "guidelineRecommendation"
  | "guidelineAnalysis"
  | "secondOpinion"
  | "trials"
  | "molecularTumorBoard";

export type RunAllChildRow = typeof runAllChildJobs.$inferSelect;
export type RunAllRunRow = typeof runAllRuns.$inferSelect;

export type ChildPayload = {
  patientId: string;
  language: string;
  userRole: string;
  guidelineId?: string | null;
  audience?: "patient" | "caregiver";
  limit?: number;
  assessmentLimit?: number;
  sources?: TumorBoardSources;
  recommendationResult?: unknown;
  recommendationOutcome?: GuidelineSchedulingOutcome;
  linkedJobId?: string | null;
  patientSnapshotId?: string;
  patientSnapshotHash?: string;
  conditionKey?: string;
  force?: boolean;
  recoverySourceId?: string;
  analysisRunId?: string;
};

export type DispatchChildResult =
  | {
      status: "queued";
      linkedJobId?: string;
      refundReason?: string;
    }
  | {
      status: "completed";
      linkedJobId?: string;
      result?: unknown;
      outcome?: GuidelineSchedulingOutcome;
      refundReason?: string;
    }
  | { status: "skipped"; reason: string };

export type UnderlyingChildStatus = {
  status: "active" | "completed" | "failed";
  completedAt: Date | null;
  lastError: string | null;
};

export interface RunAllToolAdapter {
  dependencies: readonly RunAllTool[];
  dispatch(
    env: Env,
    run: RunAllRunRow,
    child: RunAllChildRow,
    payload: ChildPayload,
    language: string,
  ): Promise<DispatchChildResult>;
  readUnderlyingStatus(
    child: RunAllChildRow,
  ): Promise<UnderlyingChildStatus | null>;
}

export function parseRunAllChildPayload(payload: string | null): ChildPayload {
  if (payload) {
    try {
      return JSON.parse(payload) as ChildPayload;
    } catch {
      // Fall through to the inert legacy payload.
    }
  }
  return { patientId: "", language: DEFAULT_LANGUAGE, userRole: "patient" };
}

export function stringifyRunAllChildPayload(payload: ChildPayload): string {
  return JSON.stringify(payload);
}

export const RUN_ALL_TOOL_ADAPTERS: Record<RunAllTool, RunAllToolAdapter> = {
  guidelineRecommendation: {
    dependencies: [],
    dispatch: dispatchGuidelineRecommendation,
    readUnderlyingStatus: readGuidelineUnderlyingStatus,
  },
  guidelineAnalysis: {
    dependencies: ["guidelineRecommendation"],
    dispatch: dispatchGuidelineAnalysis,
    readUnderlyingStatus: readGuidelineUnderlyingStatus,
  },
  secondOpinion: {
    dependencies: ["guidelineAnalysis"],
    dispatch: dispatchSecondOpinion,
    readUnderlyingStatus: readGuidelineUnderlyingStatus,
  },
  trials: {
    dependencies: [],
    dispatch: dispatchTrials,
    readUnderlyingStatus: readTrialUnderlyingStatus,
  },
  molecularTumorBoard: {
    dependencies: [],
    dispatch: dispatchMolecularTumorBoard,
    readUnderlyingStatus: readMolecularTumorBoardUnderlyingStatus,
  },
};

async function dispatchGuidelineRecommendation(
  env: Env,
  run: RunAllRunRow,
  child: RunAllChildRow,
  payload: ChildPayload,
  language: string,
): Promise<DispatchChildResult> {
  const result = await enqueueGuidelineRecommendationJobWithReservedPayment(
    env,
    {
      jobId: child.jobId,
      patientId: run.patientId,
      limit: payload.limit ?? 1,
      language,
      snapshotId: payload.patientSnapshotId,
      snapshotHash: payload.patientSnapshotHash,
      force: payload.force,
    },
  );
  return normalizeRecommendationResponse({
    expectedJobId: child.jobId,
    actualJobId: result.jobId,
    queued: result.queued,
    cached: result.cached,
    result: result.result,
    outcome: result.outcome,
  });
}

async function dispatchGuidelineAnalysis(
  env: Env,
  run: RunAllRunRow,
  child: RunAllChildRow,
  payload: ChildPayload,
  language: string,
): Promise<DispatchChildResult> {
  const result = await enqueueGuidelineAnalysisJobWithReservedPayment(env, {
    jobId: child.jobId,
    patientId: run.patientId,
    guidelineId: requireGuidelineId(payload),
    audience: payload.audience ?? "caregiver",
    language,
    snapshotId: payload.patientSnapshotId,
    snapshotHash: payload.patientSnapshotHash,
    force: payload.force,
  });
  return normalizeQueuedResponse({
    expectedJobId: child.jobId,
    actualJobId: result.jobId,
    cached: result.cached,
  });
}

async function dispatchSecondOpinion(
  env: Env,
  run: RunAllRunRow,
  child: RunAllChildRow,
  payload: ChildPayload,
  language: string,
): Promise<DispatchChildResult> {
  const result = await enqueueSecondOpinionJobWithReservedPayment(env, {
    jobId: child.jobId,
    patientId: run.patientId,
    guidelineId: requireGuidelineId(payload),
    contextHash: payload.patientSnapshotHash,
    language,
    force: payload.force,
    analysisRunId: payload.analysisRunId,
  });
  return normalizeQueuedResponse({
    expectedJobId: child.jobId,
    actualJobId: result.jobId,
    cached: result.cached,
  });
}

async function dispatchTrials(
  env: Env,
  run: RunAllRunRow,
  child: RunAllChildRow,
  payload: ChildPayload,
  language: string,
): Promise<DispatchChildResult> {
  const result = await triggerTrialMatchingJob(env, {
    patientId: run.patientId,
    requestedBy: run.billingUserId,
    userRole: payload.userRole,
    jobId: child.jobId,
    paymentMode: "reserved",
    assessmentLimit: payload.assessmentLimit ?? DEFAULT_TRIAL_ASSESSMENT_LIMIT,
    language,
    snapshotId: payload.patientSnapshotId,
    snapshotHash: payload.patientSnapshotHash,
    force: payload.force,
  });
  return result.jobId === child.jobId
    ? { status: "queued" }
    : { status: "skipped", reason: "trial_matching_reused" };
}

async function dispatchMolecularTumorBoard(
  env: Env,
  run: RunAllRunRow,
  child: RunAllChildRow,
  payload: ChildPayload,
  language: string,
): Promise<DispatchChildResult> {
  if (!payload.sources) {
    throw new Error("molecular_tumor_board_sources_missing");
  }
  const result = await startMolecularTumorBoardTask(env, {
    patientId: run.patientId,
    billingUserId: run.billingUserId,
    userRole: payload.userRole,
    sources: payload.sources,
    snapshotId: payload.patientSnapshotId,
    snapshotHash: payload.patientSnapshotHash,
    language: resolveLanguageCode(language),
    taskId: child.jobId,
    paymentMode: "reserved",
    force: payload.force,
  });
  if (result.cached || result.taskId !== child.jobId) {
    return result.taskId === child.jobId
      ? { status: "completed" }
      : { status: "skipped", reason: "molecular_tumor_board_cached" };
  }
  if (result.status === "completed") return { status: "completed" };
  if (result.status === "queued" || result.status === "processing") {
    return { status: "queued" };
  }
  return { status: "skipped", reason: "molecular_tumor_board_reused" };
}

async function readGuidelineUnderlyingStatus(
  child: RunAllChildRow,
): Promise<UnderlyingChildStatus | null> {
  const payload = parseRunAllChildPayload(child.payload);
  const jobId =
    child.tool === "guidelineRecommendation" && payload.linkedJobId
      ? payload.linkedJobId
      : child.jobId;
  return normalizeUnderlyingStatus(
    await db.query.guidelineJobs.findFirst({
      where: eq(guidelineJobs.id, jobId),
    }),
  );
}

async function readTrialUnderlyingStatus(
  child: RunAllChildRow,
): Promise<UnderlyingChildStatus | null> {
  return normalizeUnderlyingStatus(
    await db.query.trialMatchingJobs.findFirst({
      where: eq(trialMatchingJobs.id, child.jobId),
    }),
  );
}

async function readMolecularTumorBoardUnderlyingStatus(
  child: RunAllChildRow,
): Promise<UnderlyingChildStatus | null> {
  return normalizeUnderlyingStatus(
    await db.query.molecularTumorBoardReports.findFirst({
      where: eq(molecularTumorBoardReports.id, child.jobId),
    }),
  );
}

function normalizeUnderlyingStatus(
  row:
    | { status: string; completedAt: Date | null; lastError: string | null }
    | null
    | undefined,
): UnderlyingChildStatus | null {
  if (!row) return null;
  if (row.status === "completed" || row.status === "failed") {
    return {
      status: row.status,
      completedAt: row.completedAt,
      lastError: row.lastError,
    };
  }
  return { status: "active", completedAt: null, lastError: null };
}

function normalizeQueuedResponse(input: {
  expectedJobId: string;
  actualJobId: string | null;
  cached?: boolean;
}): DispatchChildResult {
  const sameJob = input.actualJobId === input.expectedJobId;
  if (input.cached) {
    return sameJob
      ? { status: "completed" }
      : { status: "skipped", reason: "cached_result_reused" };
  }
  return sameJob
    ? { status: "queued" }
    : { status: "skipped", reason: "existing_job_reused" };
}

function normalizeRecommendationResponse(input: {
  expectedJobId: string;
  actualJobId: string | null;
  queued: boolean;
  cached?: boolean;
  result?: unknown;
  outcome?: GuidelineSchedulingOutcome;
}): DispatchChildResult {
  const returnedJobId = input.actualJobId ?? input.expectedJobId;
  const reused = Boolean(
    input.actualJobId && input.actualJobId !== input.expectedJobId,
  );
  if (input.queued && !reused) return { status: "queued" };
  if (input.cached) {
    const outcome = resolveGuidelineSchedulingOutcome({
      outcome: input.outcome,
      result: input.result,
    });
    return {
      status: "completed",
      linkedJobId: reused ? returnedJobId : undefined,
      result: input.result,
      outcome,
      refundReason: reused ? "guideline_recommendation_cached" : undefined,
    };
  }
  if (input.actualJobId) {
    return {
      status: "queued",
      linkedJobId: reused ? input.actualJobId : undefined,
      refundReason: reused ? "guideline_recommendation_reused" : undefined,
    };
  }
  return { status: "skipped", reason: "guideline_recommendation_reused" };
}

function requireGuidelineId(payload: ChildPayload): string {
  const guidelineId = payload.guidelineId?.trim();
  if (!guidelineId) throw new Error("guideline_id_missing");
  return guidelineId;
}

function resolveLanguageCode(language: string): LanguageCode {
  return isLanguageCode(language) ? language : DEFAULT_LANGUAGE;
}
