import { requireSnapshotLineage } from "@workers/shared/analysis-lineage";
import { isLlmJobRuntimeV2GuidelineEnabled } from "@workers/shared/llm-jobs/flags";
import { and, desc, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { guidelineAnalysisRuns, guidelineJobs } from "~/lib/database/schema";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import type { GuidelineAnalysisAudience } from "~/lib/guideline/contract";
import { isActiveOrPendingLlmJobStatus } from "~/lib/llm-jobs/view";
import { ensureLatestSnapshot } from "./patient-context.server";
import {
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
} from "./payment-gate.server";
import {
  type GuidelineSchedulingOutcome,
  resolveGuidelineSchedulingOutcome,
} from "./run-all-outcome";

type GuidelineRecommendationResponse = {
  patientId: string;
  contextHash: string;
  recommendations: Array<{
    guidelineId: string;
    rationale: string;
    confidence: number;
  }>;
};

type GuidelineAnalysisResponse = {
  cached: boolean;
  run: GuidelineWorkerAnalysis;
};

type GuidelineWorkerAnalysis = {
  id: string;
  patientId: string;
  guidelineId: string;
  audience?: GuidelineAnalysisAudience;
  contextHash: string;
  snapshotId: string;
  summary: string | null;
  sections: GuidelineAnalysisPayload | null;
  analysis: GuidelineAnalysisPayload | null;
  status: string;
  model: string;
  latencyMs: number;
  metadata: Record<string, unknown> | null;
  generatedAt: string | null;
  updatedAt: string | null;
};

type GuidelineAnalysisPayload = {
  overallAssessment?:
    | "compliant"
    | "partially_compliant"
    | "non_compliant"
    | "needs_attention"
    | "unable_to_assess"
    | "insufficient_evidence"
    | "not_assessed";
  complianceScore?: number | null;
  summary?: string;
  recommendations?: string[];
  gaps?: string[];
  education?: string[];
};

type EnvWithGuidelineService = Env & {
  GUIDELINE_SERVICE?: Fetcher;
  API_AUTH_TOKEN?: string;
};

type GuidelineJobRow = typeof guidelineJobs.$inferSelect;

type GuidelineJobResponse = {
  jobId: string;
  queued: boolean;
  cached?: boolean;
  outcome: GuidelineSchedulingOutcome;
  contextHash?: string | null;
  result?: unknown;
};

type GuidelineWorkerJobResponse = Omit<GuidelineJobResponse, "outcome"> & {
  outcome?: GuidelineSchedulingOutcome;
};

type GuidelineRequestInit = {
  method?: string;
  body?: unknown;
  signal?: AbortSignal;
  searchParams?: URLSearchParams | Record<string, string | null | undefined>;
};

const DEFAULT_RECOMMENDATION_LIMIT = 5;
const RECOMMENDATION_JOB_REUSE_WINDOW_MS = 2 * 60 * 1000; // Align with worker retry window
const ANALYSIS_JOB_REUSE_WINDOW_MS = 2 * 60 * 1000; // Align with worker retry window

export async function requestGuidelineRecommendations(
  env: EnvWithGuidelineService,
  patientId: string,
  init?: {
    signal?: AbortSignal;
    limit?: number;
    language?: string;
  },
): Promise<GuidelineRecommendationResponse> {
  return requestGuidelineWorker<GuidelineRecommendationResponse>(
    env,
    "/v1/guidelines/recommend",
    {
      method: "POST",
      body: {
        patientId,
        limit: init?.limit,
        language: init?.language,
      },
      signal: init?.signal,
    },
  );
}

export async function triggerGuidelineAnalysis(
  env: EnvWithGuidelineService,
  input: {
    patientId: string;
    guidelineId: string;
    audience?: GuidelineAnalysisAudience;
    force?: boolean;
    language?: string;
  },
): Promise<GuidelineAnalysisResponse> {
  return requestGuidelineWorker<GuidelineAnalysisResponse>(
    env,
    "/v1/guidelines/analyze",
    {
      method: "POST",
      body: input,
    },
  );
}

export type GuidelineJobWithPaymentResponse = GuidelineJobResponse & {
  paymentRecordId: string | null;
};

export async function enqueueGuidelineRecommendationJobWithReservedPayment(
  env: EnvWithGuidelineService,
  input: {
    jobId: string;
    patientId: string;
    limit?: number;
    language?: string;
    languageRequest?: string;
    languageRequestSource?: string;
    languageStoredPreference?: string;
    languageEffectiveSource?: string;
    snapshotId?: string;
    snapshotHash?: string;
    force?: boolean;
  },
): Promise<GuidelineJobResponse> {
  const requestedLimit = Math.max(
    1,
    Math.min(
      input.limit ?? DEFAULT_RECOMMENDATION_LIMIT,
      DEFAULT_RECOMMENDATION_LIMIT,
    ),
  );

  const response = await requestGuidelineWorker<GuidelineWorkerJobResponse>(
    env,
    "/v1/guidelines/jobs/recommend",
    {
      method: "POST",
      body: {
        jobId: input.jobId,
        patientId: input.patientId,
        limit: requestedLimit,
        language: input.language ?? "en",
        languageRequest: input.languageRequest,
        languageRequestSource: input.languageRequestSource,
        languageStoredPreference: input.languageStoredPreference,
        languageEffectiveSource: input.languageEffectiveSource,
        snapshotId: input.snapshotId,
        snapshotHash: input.snapshotHash,
        force: input.force,
      },
    },
  );
  return {
    ...response,
    outcome: resolveGuidelineSchedulingOutcome(response),
  };
}

export async function enqueueGuidelineAnalysisJobWithReservedPayment(
  env: EnvWithGuidelineService,
  input: {
    jobId: string;
    patientId: string;
    guidelineId: string;
    audience?: GuidelineAnalysisAudience;
    force?: boolean;
    language?: string;
    languageRequest?: string;
    languageRequestSource?: string;
    languageStoredPreference?: string;
    languageEffectiveSource?: string;
    snapshotId?: string;
    snapshotHash?: string;
  },
): Promise<GuidelineJobResponse> {
  const response = await requestGuidelineWorker<GuidelineWorkerJobResponse>(
    env,
    "/v1/guidelines/jobs/analyze",
    {
      method: "POST",
      body: {
        jobId: input.jobId,
        patientId: input.patientId,
        guidelineId: input.guidelineId,
        audience: input.audience,
        force: input.force,
        language: input.language,
        languageRequest: input.languageRequest,
        languageRequestSource: input.languageRequestSource,
        languageStoredPreference: input.languageStoredPreference,
        languageEffectiveSource: input.languageEffectiveSource,
        snapshotId: input.snapshotId,
        snapshotHash: input.snapshotHash,
      },
    },
  );
  return {
    ...response,
    outcome: resolveGuidelineSchedulingOutcome(response),
  };
}

export async function scheduleGuidelineRecommendationJob(
  env: EnvWithGuidelineService,
  input: {
    patientId: string;
    userId: string;
    userRole: string;
    limit?: number;
    language?: string;
    languageRequest?: string;
    languageRequestSource?: string;
    languageStoredPreference?: string;
    languageEffectiveSource?: string;
    force?: boolean;
  },
): Promise<GuidelineJobWithPaymentResponse> {
  // Ensure we have an up-to-date snapshot before charging credits
  const snapshot = await ensureLatestSnapshot(db, input.patientId);
  if (!snapshot) {
    throw new Error(
      "snapshot_missing: we couldn't find any processed documents for this patient",
    );
  }

  const requestedLimit = input.limit ?? DEFAULT_RECOMMENDATION_LIMIT;
  const requestedLanguage = input.language ?? "en";
  const boundedRequestedLimit = Math.max(
    1,
    Math.min(requestedLimit, DEFAULT_RECOMMENDATION_LIMIT),
  );
  if (input.force && !["admin", "support"].includes(input.userRole)) {
    throw new Error("guideline_recommendation_force_forbidden");
  }
  const snapshotMetadata = parsePatientSnapshotMetadata(snapshot.metadata);
  const conditionFingerprint =
    snapshotMetadata?.schemaVersion === 3 &&
    snapshotMetadata.condition?.resolverVersion === 3
      ? snapshotMetadata.condition.conditionFingerprint
      : null;
  if (!conditionFingerprint) {
    throw new Error("condition_unresolved");
  }

  const existingJob = input.force
    ? null
    : await findReusableRecommendationJob({
        patientId: input.patientId,
        contextHash: snapshot.inputHash,
        requestedLimit: boundedRequestedLimit,
        requestedLanguage,
        conditionFingerprint,
      });

  if (existingJob) {
    const isPending = isActiveOrPendingLlmJobStatus(existingJob.status);
    const isFresh =
      Date.now() - existingJob.queuedAt.getTime() <
      RECOMMENDATION_JOB_REUSE_WINDOW_MS;

    if (existingJob.status === "completed" && existingJob.result) {
      return {
        jobId: existingJob.id,
        queued: false,
        cached: true,
        contextHash: snapshot.inputHash,
        result: existingJob.result,
        outcome: resolveGuidelineSchedulingOutcome({
          result: existingJob.result,
        }),
        paymentRecordId: null,
      };
    }

    if (isPending && isFresh) {
      return {
        jobId: existingJob.id,
        queued: false,
        cached: false,
        contextHash: snapshot.inputHash,
        outcome: "result",
        paymentRecordId: null,
      };
    }
  }

  const jobId = crypto.randomUUID();
  let paymentRecordId: string | null = null;
  try {
    const paymentResult = await processJobPayment(
      input.userId,
      input.userRole,
      jobId,
      "guideline_recommendation",
    );

    if (!paymentResult.canProceed) {
      throw new PaymentRequiredError(
        paymentResult.reason,
        paymentResult.creditBalance,
        paymentResult.freeTrialRemaining,
      );
    }

    paymentRecordId = paymentResult.paymentRecordId;

    const result = await enqueueGuidelineRecommendationJobWithReservedPayment(
      env,
      {
        jobId,
        patientId: input.patientId,
        limit: boundedRequestedLimit,
        language: requestedLanguage,
        languageRequest: input.languageRequest,
        languageRequestSource: input.languageRequestSource,
        languageStoredPreference: input.languageStoredPreference,
        languageEffectiveSource: input.languageEffectiveSource,
        snapshotId: snapshot.id,
        snapshotHash: snapshot.inputHash,
        force: input.force,
      },
    );

    if (paymentRecordId && (!result.queued || result.cached)) {
      await refundPaymentRecord(
        paymentRecordId,
        "guideline_recommendation_cached",
      );
      return { ...result, paymentRecordId: null };
    }

    return { ...result, paymentRecordId };
  } catch (error) {
    if (paymentRecordId) {
      await refundPaymentRecord(
        paymentRecordId,
        "guideline_recommendation_error",
      );
    }
    throw error;
  }
}

export async function scheduleGuidelineAnalysisJob(
  env: EnvWithGuidelineService,
  input: {
    patientId: string;
    guidelineId: string;
    audience?: GuidelineAnalysisAudience;
    userId: string;
    userRole: string;
    force?: boolean;
    language?: string;
    languageRequest?: string;
    languageRequestSource?: string;
    languageStoredPreference?: string;
    languageEffectiveSource?: string;
  },
): Promise<GuidelineJobWithPaymentResponse> {
  // Ensure we have an up-to-date snapshot before charging credits.
  const snapshot = await ensureLatestSnapshot(db, input.patientId);
  if (!snapshot) {
    throw new Error(
      "snapshot_missing: we couldn't find any processed documents for this patient",
    );
  }

  const requestedLanguage = input.language ?? "en";
  const requestedAudience = input.audience ?? "patient";
  const forceFlag = Boolean(input.force);

  if (!forceFlag) {
    const completedRun = await findCompletedAnalysisRun({
      patientId: input.patientId,
      guidelineId: input.guidelineId,
      contextHash: snapshot.inputHash,
      requestedLanguage,
      requestedAudience,
    });
    if (completedRun) {
      return {
        jobId: completedRun.id,
        queued: false,
        cached: true,
        contextHash: snapshot.inputHash,
        paymentRecordId: null,
        outcome: "result",
      };
    }
  }

  const existingJob = await findReusableAnalysisJob({
    patientId: input.patientId,
    guidelineId: input.guidelineId,
    contextHash: snapshot.inputHash,
    requestedLanguage,
    requestedAudience,
    requestedForce: forceFlag,
  });

  if (existingJob) {
    const isPending = isActiveOrPendingLlmJobStatus(existingJob.status);
    const isFresh =
      Date.now() - existingJob.queuedAt.getTime() <
      ANALYSIS_JOB_REUSE_WINDOW_MS;

    if (existingJob.status === "completed" && existingJob.result) {
      if (!forceFlag || isFresh) {
        return {
          jobId: existingJob.id,
          queued: false,
          cached: true,
          contextHash: snapshot.inputHash,
          result: existingJob.result,
          outcome: "result",
          paymentRecordId: null,
        };
      }
    }

    if (isPending && isFresh) {
      return {
        jobId: existingJob.id,
        queued: false,
        cached: false,
        contextHash: snapshot.inputHash,
        outcome: "result",
        paymentRecordId: null,
      };
    }
  }

  const canonical = isLlmJobRuntimeV2GuidelineEnabled(env);
  if (canonical) requireSnapshotLineage(input.patientId, snapshot);
  const jobId = crypto.randomUUID();
  let paymentRecordId: string | null = null;
  try {
    const paymentResult = await processJobPayment(
      input.userId,
      input.userRole,
      jobId,
      "guideline_analysis",
    );

    if (!paymentResult.canProceed) {
      throw new PaymentRequiredError(
        paymentResult.reason,
        paymentResult.creditBalance,
        paymentResult.freeTrialRemaining,
      );
    }

    paymentRecordId = paymentResult.paymentRecordId;

    const result = await enqueueGuidelineAnalysisJobWithReservedPayment(env, {
      jobId,
      ...(canonical && {
        snapshotId: snapshot.id,
        snapshotHash: snapshot.inputHash,
      }),
      patientId: input.patientId,
      guidelineId: input.guidelineId,
      audience: requestedAudience,
      force: forceFlag,
      language: requestedLanguage,
      languageRequest: input.languageRequest,
      languageRequestSource: input.languageRequestSource,
      languageStoredPreference: input.languageStoredPreference,
      languageEffectiveSource: input.languageEffectiveSource,
    });

    if (paymentRecordId && (!result.queued || result.cached)) {
      await refundPaymentRecord(
        paymentRecordId,
        result.cached
          ? "guideline_analysis_cached"
          : "guideline_analysis_reused",
      );
      return { ...result, paymentRecordId: null };
    }

    return { ...result, paymentRecordId };
  } catch (error) {
    if (paymentRecordId) {
      await refundPaymentRecord(paymentRecordId, "guideline_analysis_error");
    }
    throw error;
  }
}

export async function fetchGuidelineAnalysis(
  env: EnvWithGuidelineService,
  input: {
    patientId: string;
    guidelineId: string;
    audience?: GuidelineAnalysisAudience;
    contextHash?: string;
    language?: string;
  },
): Promise<GuidelineAnalysisResponse> {
  const params = new URLSearchParams({
    patientId: input.patientId,
    guidelineId: input.guidelineId,
  });
  if (input.contextHash) {
    params.set("contextHash", input.contextHash);
  }
  if (input.language) {
    params.set("language", input.language);
  }
  if (input.audience) {
    params.set("audience", input.audience);
  }
  return requestGuidelineWorker<GuidelineAnalysisResponse>(
    env,
    "/v1/guidelines/analysis",
    {
      method: "GET",
      searchParams: params,
    },
  );
}

async function requestGuidelineWorker<T>(
  env: EnvWithGuidelineService,
  path: string,
  init: GuidelineRequestInit,
): Promise<T> {
  const binding = env.GUIDELINE_SERVICE;
  if (!binding) {
    throw new Error("GUIDELINE_SERVICE binding is not configured");
  }
  const apiToken = env.API_AUTH_TOKEN;
  if (!apiToken) {
    throw new Error("API_AUTH_TOKEN is not configured");
  }
  const url = new URL(path, "https://guideline.internal");
  if (init.searchParams) {
    const params =
      init.searchParams instanceof URLSearchParams
        ? init.searchParams
        : new URLSearchParams();
    if (!(init.searchParams instanceof URLSearchParams)) {
      for (const [key, value] of Object.entries(init.searchParams)) {
        if (value != null) params.set(key, value);
      }
    }
    url.search = params.toString();
  }
  const headers = new Headers();
  headers.set("x-api-key", apiToken);
  if (init.body) {
    headers.set("content-type", "application/json");
  }
  const response = await binding.fetch(url.toString(), {
    method: init.method ?? "GET",
    headers,
    body: init.body ? JSON.stringify(init.body) : undefined,
    signal: init.signal,
  });
  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `Guideline worker responded with ${response.status}: ${text}`,
    );
  }
  return (await response.json()) as T;
}

function safeParseJson<T>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

async function findReusableRecommendationJob(input: {
  patientId: string;
  contextHash: string;
  requestedLimit: number;
  requestedLanguage: string;
  conditionFingerprint: string;
}): Promise<(GuidelineJobRow & { result?: unknown }) | null> {
  const [job] = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, input.patientId),
        eq(guidelineJobs.contextHash, input.contextHash),
        eq(guidelineJobs.type, "recommendation"),
      ),
    )
    .orderBy(desc(guidelineJobs.queuedAt))
    .limit(1);

  if (!job) return null;

  const payload = safeParseJson<{
    limit?: number;
    recommendationContractVersion?: number;
    conditionFingerprint?: string;
  }>(job.payload);
  const jobLimit = Math.max(
    1,
    Math.min(
      payload?.limit ?? DEFAULT_RECOMMENDATION_LIMIT,
      DEFAULT_RECOMMENDATION_LIMIT,
    ),
  );
  const jobLanguage = job.language ?? "en";

  // Only reuse if the payload matches the current request
  if (
    jobLimit !== input.requestedLimit ||
    jobLanguage !== input.requestedLanguage ||
    payload?.recommendationContractVersion !== 2 ||
    payload.conditionFingerprint !== input.conditionFingerprint
  ) {
    return null;
  }

  return {
    ...job,
    result: safeParseJson(job.result),
  };
}

async function findCompletedAnalysisRun(input: {
  patientId: string;
  guidelineId: string;
  contextHash: string;
  requestedLanguage: string;
  requestedAudience: GuidelineAnalysisAudience;
}): Promise<{ id: string } | null> {
  const [run] = await db
    .select({ id: guidelineAnalysisRuns.id })
    .from(guidelineAnalysisRuns)
    .where(
      and(
        eq(guidelineAnalysisRuns.patientId, input.patientId),
        eq(guidelineAnalysisRuns.guidelineId, input.guidelineId),
        eq(guidelineAnalysisRuns.audience, input.requestedAudience),
        eq(guidelineAnalysisRuns.contextHash, input.contextHash),
        eq(guidelineAnalysisRuns.language, input.requestedLanguage),
        eq(guidelineAnalysisRuns.status, "completed"),
      ),
    )
    .limit(1);

  return run ?? null;
}

async function findReusableAnalysisJob(input: {
  patientId: string;
  guidelineId: string;
  contextHash: string;
  requestedLanguage: string;
  requestedAudience: GuidelineAnalysisAudience;
  requestedForce: boolean;
}): Promise<(GuidelineJobRow & { result?: unknown }) | null> {
  const [job] = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, input.patientId),
        eq(guidelineJobs.guidelineId, input.guidelineId),
        eq(guidelineJobs.audience, input.requestedAudience),
        eq(guidelineJobs.contextHash, input.contextHash),
        eq(guidelineJobs.type, "analysis"),
      ),
    )
    .orderBy(desc(guidelineJobs.queuedAt))
    .limit(1);

  if (!job) return null;

  const payload = safeParseJson<{ force?: boolean }>(job.payload);
  const jobForce = Boolean(payload?.force);
  const jobLanguage = job.language ?? "en";

  if (
    jobForce !== input.requestedForce ||
    jobLanguage !== input.requestedLanguage
  ) {
    return null;
  }

  return {
    ...job,
    result: safeParseJson(job.result),
  };
}

export type { GuidelineRecommendationResponse, GuidelineWorkerAnalysis };

export { PaymentRequiredError };
