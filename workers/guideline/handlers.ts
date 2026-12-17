import { requireSnapshotLineage } from "@workers/shared/analysis-lineage";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import { createGeminiClient } from "@workers/shared/gemini";
import { resolveGuidelineContent } from "@workers/shared/guideline-content";
import { jsonResponse } from "@workers/shared/http";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import {
  createNewLlmJob,
  ensureClaimableLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import {
  loadLatestSnapshot,
  loadRequiredSnapshotLineage,
  loadSnapshotByIdFromDb,
  type SnapshotRecord,
} from "@workers/shared/patient-snapshot";
import {
  createGuidelineQueueMessage,
  type GuidelineQueueMessage,
  normalizeQueueLanguage,
} from "@workers/shared/queues";
import { and, desc, eq, inArray } from "drizzle-orm";
import { buildVersionedAnalysisKey } from "~/lib/analysis-report/prompt-contract";
import {
  type AnalysisReportVersions,
  getRequestedAnalysisReportVersions,
  resolveAnalysisReportCompatibility,
} from "~/lib/analysis-report/versioning";
import { guidelineJobs } from "~/lib/database/schema";
import type { GuidelineAnalysisAudience } from "~/lib/guideline/contract";
import { validateGuidelineAnalysisPayload } from "~/lib/guideline/report";
import { resolveCanonicalNccnGuidelineId } from "~/lib/guidelines/nccn-data.server";
import { resolveGuidelineSchedulingOutcome } from "~/lib/services/run-all-outcome";
import type { GuidelineJobRow } from "./persistence";
import { createGuidelineRecommendations } from "./prompts";
import {
  loadLatestInFlightRecommendationJob,
  loadLatestRecommendationJob,
  RECOMMENDATION_CONTRACT_VERSION,
  recommendationContext,
} from "./recommendation-contract";
import { GUIDELINE_MAX_JOB_LATENCY_MS } from "./retry";
import {
  type GuidelineAnalysisRow,
  type GuidelineRouteContext,
  loadAnalysisRun,
  performGuidelineAnalysis,
  upsertAnalysisRun,
} from "./shared";
import {
  boundRecommendationLimit,
  DEFAULT_RECOMMENDATION_LIMIT,
  type GuidelineScheduleJobResult,
  isGuidelineRuntimeV2Enabled,
  type LanguageContext,
  normalizeGuidelineAudience,
  normalizeSuppliedJobId,
  resolveCaregiverGuideContentForAudience,
} from "./utils";

async function resolveScheduledSnapshot(
  context: GuidelineRouteContext,
  patientId: string,
  snapshotId?: string,
  snapshotHash?: string,
): Promise<SnapshotRecord | null> {
  if (!snapshotId && !snapshotHash) {
    return loadLatestSnapshot(context, patientId);
  }
  if (!snapshotId || !snapshotHash) return null;
  const snapshot = await loadSnapshotByIdFromDb(
    getWorkerDb(context.env),
    patientId,
    snapshotId,
  );
  return snapshot?.inputHash === snapshotHash ? snapshot : null;
}

export async function handleRecommendGuidelines(
  context: GuidelineRouteContext,
) {
  ensureAuthorized(context);
  const { patientId, limit, language } = await parseJsonBody<{
    patientId: string;
    limit?: number;
    language?: string;
  }>(context.request, {
    patientId: "string",
    limit: "number?",
    language: "string?",
  });

  const snapshot = await loadLatestSnapshot(context, patientId);
  if (!snapshot) {
    throw new HttpError(404, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }

  const client = createGeminiClient(context);
  const resolved = recommendationContext(snapshot);
  if (!resolved) {
    throw new HttpError(409, "Primary condition requires resolution", {
      code: "condition_unresolved",
      expose: true,
    });
  }
  const recommendations = await createGuidelineRecommendations(
    client,
    snapshot.summary,
    limit ?? DEFAULT_RECOMMENDATION_LIMIT,
    context.logger,
    language,
    resolved.condition,
  );

  return jsonResponse({
    patientId,
    contextHash: snapshot.inputHash,
    recommendations,
  });
}

export async function handleAnalyzeGuideline(context: GuidelineRouteContext) {
  ensureAuthorized(context);
  const {
    patientId,
    guidelineId,
    force,
    language,
    audience: rawAudience,
  } = await parseJsonBody<{
    patientId: string;
    guidelineId: string;
    force?: boolean;
    language?: string;
    audience?: string;
  }>(context.request, {
    patientId: "string",
    guidelineId: "string",
    force: "boolean?",
    language: "string?",
    audience: "string?",
  });
  const canonicalGuidelineId =
    resolveCanonicalNccnGuidelineId(guidelineId) ?? guidelineId;
  const audience = normalizeGuidelineAudience(rawAudience);
  const versions = getRequestedAnalysisReportVersions(context.env, "guideline");

  const guidelineContent = resolveGuidelineContent(canonicalGuidelineId);
  if (!guidelineContent) {
    throw new HttpError(400, "Unknown guideline identifier", {
      code: "guideline_unknown",
      expose: true,
    });
  }
  const caregiverGuideContent =
    resolveCaregiverGuideContentForAudience(audience);

  const snapshot = await loadLatestSnapshot(context, patientId);
  if (!snapshot) {
    throw new HttpError(404, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }

  const resolvedLanguage = normalizeQueueLanguage(language);

  const existing = await loadAnalysisRun(
    context,
    patientId,
    canonicalGuidelineId,
    snapshot.inputHash,
    resolvedLanguage,
    audience,
    versions,
  );
  if (existing?.status === "completed" && !force) {
    return jsonResponse({
      cached: true as const,
      run: serializeAnalysis(existing),
    });
  }

  const logger = context.logger.child({
    patientId,
    guidelineId: canonicalGuidelineId,
    contextHash: snapshot.inputHash,
  });
  const startedAt = Date.now();
  const client = createGeminiClient(context);
  const analysis = await performGuidelineAnalysis(
    client,
    snapshot.summary,
    canonicalGuidelineId,
    guidelineContent,
    logger,
    resolvedLanguage,
    {
      audience,
      caregiverGuideContent,
      executiveSummaryLength: "expanded",
      promptVersion: versions.promptVersion,
    },
  );
  const latencyMs = Date.now() - startedAt;

  const stored = await upsertAnalysisRun(
    context,
    {
      patientId,
      guidelineId: canonicalGuidelineId,
      audience,
      snapshot,
      language: resolvedLanguage,
      payload: analysis,
      latencyMs,
      versions,
    },
    logger,
  );

  return jsonResponse({
    cached: false as const,
    run: serializeAnalysis(stored),
  });
}

export async function handleGetGuidelineAnalysis(
  context: GuidelineRouteContext,
) {
  ensureAuthorized(context);
  const url = new URL(context.request.url);
  const patientId = url.searchParams.get("patientId");
  const guidelineId = url.searchParams.get("guidelineId");
  if (!patientId || !guidelineId) {
    throw new HttpError(400, "patientId and guidelineId are required", {
      code: "missing_params",
      expose: true,
    });
  }
  const contextHash = url.searchParams.get("contextHash") ?? undefined;
  const language = url.searchParams.get("language") ?? undefined;
  const audience = normalizeGuidelineAudience(url.searchParams.get("audience"));
  const versions = getRequestedAnalysisReportVersions(context.env, "guideline");

  const run = await loadAnalysisRun(
    context,
    patientId,
    guidelineId,
    contextHash,
    language,
    audience,
    versions,
  );
  if (!run) {
    throw new HttpError(404, "Guideline analysis not found", {
      code: "analysis_missing",
      expose: true,
    });
  }

  if (run.status === "pending") {
    throw new HttpError(409, "Guideline analysis is still processing", {
      code: "analysis_pending",
      expose: true,
    });
  }

  if (run.status === "failed") {
    throw new HttpError(500, "Guideline analysis failed", {
      code: "analysis_failed",
      expose: true,
    });
  }

  return jsonResponse({ run: serializeAnalysis(run) });
}

function ensureAuthorized(context: GuidelineRouteContext) {
  const expected = (context.env as Env & { API_AUTH_TOKEN?: string })
    .API_AUTH_TOKEN;
  if (!expected) {
    throw new HttpError(500, "API authentication not configured", {
      code: "guideline_auth_missing",
      expose: false,
    });
  }

  const provided =
    context.request.headers.get("x-api-key") ??
    extractBearerToken(context.request.headers.get("authorization"));
  if (!provided || !timingSafeEqual(expected, provided)) {
    throw new HttpError(401, "Unauthorized", {
      code: "guideline_auth_invalid",
      expose: true,
    });
  }
}

function extractBearerToken(header: string | null): string | null {
  if (!header) return null;
  const [scheme, token] = header.split(/\s+/u);
  if (scheme?.toLowerCase() === "bearer" && token) {
    return token;
  }
  return null;
}

function timingSafeEqual(a: string, b: string) {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);
  if (aBytes.length !== bBytes.length) {
    return false;
  }
  let result = 0;
  for (let index = 0; index < aBytes.length; index += 1) {
    result |= (aBytes[index] ?? 0) ^ (bBytes[index] ?? 0);
  }
  return result === 0;
}

async function parseJsonBody<T extends Record<string, unknown>>(
  request: Request,
  shape: Record<
    string,
    | "string"
    | "number"
    | "boolean"
    | "array"
    | "number?"
    | "boolean?"
    | "string?"
    | "array?"
  >,
): Promise<T> {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    throw new HttpError(400, "Body must be valid JSON", {
      code: "invalid_json",
      expose: true,
    });
  }
  if (!payload || typeof payload !== "object") {
    throw new HttpError(400, "Body must be a JSON object", {
      code: "invalid_body",
      expose: true,
    });
  }
  const result: Record<string, unknown> = {};
  for (const [key, type] of Object.entries(shape)) {
    const optional = type.endsWith("?");
    const base = optional ? type.slice(0, -1) : type;
    const value = (payload as Record<string, unknown>)[key];
    if (value === undefined || value === null) {
      if (!optional) {
        throw new HttpError(400, `Missing field "${key}"`, {
          code: "missing_field",
          expose: true,
        });
      }
      continue;
    }
    if (base === "string" && typeof value !== "string") {
      throw invalidField(key, "string");
    }
    if (base === "number" && typeof value !== "number") {
      throw invalidField(key, "number");
    }
    if (base === "boolean" && typeof value !== "boolean") {
      throw invalidField(key, "boolean");
    }
    if (base === "array" && !Array.isArray(value)) {
      throw invalidField(key, "array");
    }
    result[key] = value;
  }
  return result as T;
}

function invalidField(key: string, type: string) {
  return new HttpError(400, `Field "${key}" must be ${type}`, {
    code: "invalid_field",
    expose: true,
  });
}

async function loadLatestInFlightAnalysisJob(
  context: GuidelineRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    contextHash: string;
    language?: string;
    force: boolean;
    audience: GuidelineAnalysisAudience;
    versions: AnalysisReportVersions;
  },
): Promise<GuidelineJobRow | null> {
  const db = getWorkerDb(context.env);
  const resolvedLanguage = normalizeQueueLanguage(input.language);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, input.patientId),
        eq(guidelineJobs.guidelineId, input.guidelineId),
        eq(guidelineJobs.audience, input.audience),
        eq(guidelineJobs.contextHash, input.contextHash),
        eq(guidelineJobs.type, "analysis"),
        eq(guidelineJobs.language, resolvedLanguage),
        eq(guidelineJobs.promptVersion, input.versions.promptVersion),
        eq(guidelineJobs.schemaVersion, input.versions.schemaVersion),
        inArray(guidelineJobs.status, ["queued", "processing"]),
      ),
    )
    .orderBy(desc(guidelineJobs.queuedAt))
    .limit(10);

  const job = records.find((record) => {
    const payload = safeParseJson<{ force?: boolean }>(record.payload);
    const jobForce = Boolean(payload?.force);
    if (jobForce !== input.force) return false;
    return (
      Date.now() - record.queuedAt.getTime() <= GUIDELINE_MAX_JOB_LATENCY_MS
    );
  });

  return job ?? null;
}

async function loadLatestCompletedAnalysisJob(
  context: GuidelineRouteContext,
  input: {
    patientId: string;
    guidelineId: string;
    contextHash: string;
    language?: string;
    audience: GuidelineAnalysisAudience;
    versions: AnalysisReportVersions;
  },
): Promise<(GuidelineJobRow & { result: unknown | null }) | null> {
  const db = getWorkerDb(context.env);
  const resolvedLanguage = normalizeQueueLanguage(input.language);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(
      and(
        eq(guidelineJobs.patientId, input.patientId),
        eq(guidelineJobs.guidelineId, input.guidelineId),
        eq(guidelineJobs.audience, input.audience),
        eq(guidelineJobs.contextHash, input.contextHash),
        eq(guidelineJobs.type, "analysis"),
        eq(guidelineJobs.language, resolvedLanguage),
        eq(guidelineJobs.promptVersion, input.versions.promptVersion),
        eq(guidelineJobs.schemaVersion, input.versions.schemaVersion),
        eq(guidelineJobs.status, "completed"),
      ),
    )
    .orderBy(desc(guidelineJobs.completedAt))
    .limit(1);

  const job = records[0];
  if (!job) return null;

  let parsed: unknown | null = null;
  if (job.result) {
    try {
      parsed = JSON.parse(job.result);
    } catch {
      parsed = null;
    }
  }

  return { ...job, result: parsed } as GuidelineJobRow & {
    result: unknown | null;
  };
}

async function loadGuidelineJobById(
  context: GuidelineRouteContext,
  jobId: string,
): Promise<GuidelineJobRow | null> {
  const db = getWorkerDb(context.env);
  const records = await db
    .select()
    .from(guidelineJobs)
    .where(eq(guidelineJobs.id, jobId))
    .limit(1);
  return records[0] ?? null;
}

function assertSuppliedGuidelineJobMatches(
  job: GuidelineJobRow,
  expected:
    | {
        type: "recommendation";
        patientId: string;
        contextHash: string;
        language: string;
        limit: number;
        force: boolean;
        conditionFingerprint: string;
      }
    | {
        type: "analysis";
        patientId: string;
        guidelineId: string;
        audience: GuidelineAnalysisAudience;
        contextHash: string;
        language: string;
        force: boolean;
      },
) {
  const payload = safeParseJson<Record<string, unknown>>(job.payload) ?? {};
  const storedLanguage = normalizeQueueLanguage(job.language);
  const expectedLanguage = normalizeQueueLanguage(expected.language);
  const storedRecommendationLimit =
    typeof payload.limit === "number"
      ? boundRecommendationLimit(payload.limit)
      : undefined;
  const storedAnalysisForce = payload.force === true;
  const storedRecommendationForce = payload.force === true;
  const mismatched =
    job.type !== expected.type ||
    job.patientId !== expected.patientId ||
    job.contextHash !== expected.contextHash ||
    storedLanguage !== expectedLanguage ||
    (expected.type === "recommendation" &&
      (storedRecommendationLimit !== boundRecommendationLimit(expected.limit) ||
        payload.recommendationContractVersion !==
          RECOMMENDATION_CONTRACT_VERSION ||
        payload.conditionFingerprint !== expected.conditionFingerprint ||
        storedRecommendationForce !== expected.force)) ||
    (expected.type === "analysis" &&
      (job.guidelineId !== expected.guidelineId ||
        job.audience !== expected.audience ||
        storedAnalysisForce !== expected.force));

  if (mismatched) {
    throw new HttpError(
      409,
      "Supplied jobId belongs to another guideline job",
      {
        code: "guideline_job_id_conflict",
        expose: true,
      },
    );
  }
}

async function resolveExistingSuppliedGuidelineJob(
  context: GuidelineRouteContext,
  input:
    | {
        jobId?: string;
        type: "recommendation";
        patientId: string;
        contextHash: string;
        language: string;
        limit: number;
        force: boolean;
        conditionFingerprint: string;
      }
    | {
        jobId?: string;
        type: "analysis";
        patientId: string;
        guidelineId: string;
        audience: GuidelineAnalysisAudience;
        contextHash: string;
        language: string;
        force: boolean;
      },
): Promise<GuidelineScheduleJobResult | null> {
  const suppliedJobId = normalizeSuppliedJobId(input.jobId);
  if (!suppliedJobId) return null;

  const existingJob = await loadGuidelineJobById(context, suppliedJobId);
  if (!existingJob) return null;

  if (input.type === "analysis") {
    const versions = getRequestedAnalysisReportVersions(
      context.env,
      "guideline",
    );
    if (
      existingJob.promptVersion !== versions.promptVersion ||
      existingJob.schemaVersion !== versions.schemaVersion
    ) {
      throw new HttpError(409, "Supplied jobId has an incompatible version", {
        code: "guideline_job_version_conflict",
        expose: true,
      });
    }
  }

  assertSuppliedGuidelineJobMatches(existingJob, input);
  return reuseSuppliedGuidelineJob(context, existingJob);
}

async function reuseSuppliedGuidelineJob(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
): Promise<GuidelineScheduleJobResult> {
  if (job.status !== "completed") {
    await enqueueGuidelineJobMessage(context, job);
  }

  const parsedResult =
    job.status === "completed" && job.result ? safeParseJson(job.result) : null;

  return {
    id: job.id,
    contextHash: job.contextHash,
    cached: job.status === "completed",
    queued: job.status !== "completed",
    outcome: resolveGuidelineSchedulingOutcome({
      result: parsedResult ?? undefined,
    }),
    ...(parsedResult !== null ? { result: parsedResult } : {}),
  };
}

async function enqueueGuidelineJobMessage(
  context: GuidelineRouteContext,
  job: GuidelineJobRow,
): Promise<void> {
  if (job.type !== "recommendation" && job.type !== "analysis") {
    throw new HttpError(409, "Supplied jobId is not a guideline worker job", {
      code: "guideline_job_type_conflict",
      expose: true,
    });
  }

  const queue = context.env.GUIDELINE_QUEUE;
  if (!queue) {
    throw new HttpError(503, "Guideline queue is not configured", {
      code: "guideline_queue_missing",
    });
  }

  const payload = safeParseJson<Record<string, unknown>>(job.payload) ?? {};
  const rawLimit = payload.limit;
  const limit =
    job.type === "recommendation" && typeof rawLimit === "number"
      ? boundRecommendationLimit(rawLimit)
      : undefined;
  const force = typeof payload.force === "boolean" ? payload.force : undefined;
  const languageContext =
    payload.languageContext && typeof payload.languageContext === "object"
      ? (payload.languageContext as Record<string, unknown>)
      : undefined;
  const recommendationContractVersion =
    payload.recommendationContractVersion === RECOMMENDATION_CONTRACT_VERSION
      ? RECOMMENDATION_CONTRACT_VERSION
      : undefined;
  const condition =
    payload.condition && typeof payload.condition === "object"
      ? (payload.condition as NonNullable<GuidelineQueueMessage["condition"]>)
      : undefined;
  const conditionFingerprint =
    typeof payload.conditionFingerprint === "string"
      ? payload.conditionFingerprint
      : undefined;
  const conditionCandidates = Array.isArray(payload.conditionCandidates)
    ? (payload.conditionCandidates as NonNullable<
        GuidelineQueueMessage["conditionCandidates"]
      >)
    : undefined;

  if (isGuidelineRuntimeV2Enabled(context.env)) {
    const db = getWorkerDb(context.env);
    const ensured = await ensureClaimableLlmJob(db, {
      id: job.id,
      worker: "guideline",
      jobType: job.type,
      patientId: job.patientId,
      requestedBy: job.patientId,
      phase: "default",
      priority: "interactive",
      maxAttempts: job.maxAttempts ?? 5,
      promptVersion: job.promptVersion,
      schemaVersion: job.schemaVersion,
      payload: {
        analysisLineage:
          job.type === "analysis"
            ? await loadRequiredSnapshotLineage(
                context,
                job.patientId,
                job.contextHash,
              )
            : undefined,
        type: job.type,
        audience: normalizeGuidelineAudience(job.audience),
        guidelineId: job.guidelineId ?? undefined,
        contextHash: job.contextHash ?? undefined,
        force,
        limit,
        recommendationContractVersion,
        condition,
        conditionFingerprint,
        conditionCandidates,
        language: job.language,
        metadata: languageContext ? { languageContext } : undefined,
      },
      availableAt: new Date(),
      queuedAt: new Date(),
      legacyTable: "guideline_jobs",
      legacyJobId: job.id,
    });
    if (!ensured.shouldEnqueue) {
      return;
    }

    await dispatchLlmJob(db, queue, {
      jobId: job.id,
      worker: "guideline",
    });
    return;
  }

  await queue.send(
    createGuidelineQueueMessage({
      jobId: job.id,
      type: job.type,
      patientId: job.patientId,
      audience: normalizeGuidelineAudience(job.audience),
      guidelineId: job.guidelineId ?? undefined,
      contextHash: job.contextHash ?? undefined,
      limit,
      recommendationContractVersion,
      condition,
      conditionFingerprint,
      conditionCandidates,
      force,
      language: job.language,
      promptVersion: job.promptVersion,
      schemaVersion: job.schemaVersion,
      metadata: languageContext ? { languageContext } : undefined,
    }),
  );
}
function isGuidelineJobIdConflictError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  return (
    message.includes("guideline_jobs.id") ||
    message.includes("unique constraint failed: guideline_jobs.id")
  );
}

async function createGuidelineJob(
  context: GuidelineRouteContext,
  input:
    | {
        type: "recommendation";
        jobId?: string;
        patientId: string;
        limit: number;
        audience?: GuidelineAnalysisAudience;
        snapshot?: SnapshotRecord;
        language?: string;
        languageContext?: LanguageContext;
        force?: boolean;
      }
    | {
        type: "analysis";
        jobId?: string;
        patientId: string;
        guidelineId: string;
        audience?: GuidelineAnalysisAudience;
        snapshot?: SnapshotRecord;
        force?: boolean;
        language?: string;
        languageContext?: LanguageContext;
      },
): Promise<GuidelineScheduleJobResult> {
  const db = getWorkerDb(context.env);
  const runtimeV2Enabled = isGuidelineRuntimeV2Enabled(context.env);
  const queue = context.env.GUIDELINE_QUEUE;
  if (!queue) {
    throw new HttpError(503, "Guideline queue is not configured", {
      code: "guideline_queue_missing",
    });
  }
  const snapshot =
    "snapshot" in input && input.snapshot
      ? input.snapshot
      : await loadLatestSnapshot(context, input.patientId);
  if (!snapshot) {
    throw new HttpError(400, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }
  const suppliedJobId = normalizeSuppliedJobId(input.jobId);
  const jobId = suppliedJobId ?? crypto.randomUUID();
  const analysisLineage =
    runtimeV2Enabled && input.type === "analysis"
      ? requireSnapshotLineage(input.patientId, snapshot)
      : undefined;
  const now = new Date();
  const language = normalizeQueueLanguage(input.language);
  const audience = input.audience ?? "patient";
  const versions =
    input.type === "analysis"
      ? getRequestedAnalysisReportVersions(context.env, "guideline")
      : { promptVersion: 1, schemaVersion: 1 };
  const recommendationLimit =
    input.type === "recommendation"
      ? boundRecommendationLimit(input.limit)
      : undefined;
  const recommendation =
    input.type === "recommendation" ? recommendationContext(snapshot) : null;
  if (input.type === "recommendation" && !recommendation) {
    throw new HttpError(409, "Primary condition requires resolution", {
      code: "condition_unresolved",
      expose: true,
    });
  }
  const payload: Record<string, unknown> = {
    force: "force" in input ? (input.force ?? false) : undefined,
    limit: recommendationLimit,
    audience,
    ...(input.type === "recommendation"
      ? {
          recommendationContractVersion: RECOMMENDATION_CONTRACT_VERSION,
          condition: recommendation?.condition,
          conditionFingerprint: recommendation?.conditionFingerprint,
          conditionCandidates: recommendation?.conditionCandidates,
        }
      : {}),
  };
  if (input.languageContext) {
    payload.languageContext = input.languageContext;
  }
  try {
    await db.insert(guidelineJobs).values({
      id: jobId,
      type: input.type,
      patientId: input.patientId,
      guidelineId: "guidelineId" in input ? input.guidelineId : null,
      audience,
      contextHash: snapshot.inputHash,
      language,
      ...versions,
      generationKey:
        input.type === "analysis"
          ? buildVersionedAnalysisKey({
              engine: "guideline",
              ...versions,
              inputHash: snapshot.inputHash,
              language,
              audience,
              dependencyKey:
                input.force === true
                  ? `${input.guidelineId}:forced-job:${jobId}`
                  : input.guidelineId,
            })
          : null,
      status: "queued",
      attempts: 0,
      maxAttempts: 3,
      payload: JSON.stringify(payload),
      queuedAt: now,
      createdAt: now,
      updatedAt: now,
    });
  } catch (error) {
    if (suppliedJobId && isGuidelineJobIdConflictError(error)) {
      const existingJob = await loadGuidelineJobById(context, suppliedJobId);
      if (existingJob) {
        assertSuppliedGuidelineJobMatches(
          existingJob,
          input.type === "analysis"
            ? {
                type: "analysis",
                patientId: input.patientId,
                guidelineId: input.guidelineId,
                audience,
                contextHash: snapshot.inputHash,
                language,
                force: Boolean(input.force),
              }
            : {
                type: "recommendation",
                patientId: input.patientId,
                contextHash: snapshot.inputHash,
                language,
                limit: recommendationLimit ?? DEFAULT_RECOMMENDATION_LIMIT,
                force: Boolean(input.force),
                conditionFingerprint:
                  recommendation?.conditionFingerprint ?? "",
              },
        );
        return reuseSuppliedGuidelineJob(context, existingJob);
      }
    }
    throw error;
  }

  if (runtimeV2Enabled) {
    await createNewLlmJob(db, {
      id: jobId,
      worker: "guideline",
      jobType: input.type,
      patientId: input.patientId,
      requestedBy: input.patientId,
      phase: "default",
      priority: "interactive",
      ...versions,
      payload: {
        analysisLineage,
        type: input.type,
        audience,
        guidelineId: "guidelineId" in input ? input.guidelineId : undefined,
        contextHash: snapshot.inputHash,
        force: "force" in input ? (input.force ?? false) : undefined,
        limit: recommendationLimit,
        recommendationContractVersion:
          input.type === "recommendation"
            ? RECOMMENDATION_CONTRACT_VERSION
            : undefined,
        condition: recommendation?.condition,
        conditionFingerprint: recommendation?.conditionFingerprint,
        conditionCandidates: recommendation?.conditionCandidates,
        language,
        metadata: input.languageContext
          ? { languageContext: input.languageContext }
          : undefined,
      },
      availableAt: now,
      queuedAt: now,
      legacyTable: "guideline_jobs",
      legacyJobId: jobId,
    });
  }

  const message = createGuidelineQueueMessage({
    jobId,
    type: input.type,
    patientId: input.patientId,
    audience,
    guidelineId: "guidelineId" in input ? input.guidelineId : undefined,
    contextHash: snapshot.inputHash,
    limit: recommendationLimit,
    recommendationContractVersion:
      input.type === "recommendation"
        ? RECOMMENDATION_CONTRACT_VERSION
        : undefined,
    condition: recommendation?.condition,
    conditionFingerprint: recommendation?.conditionFingerprint,
    conditionCandidates: recommendation?.conditionCandidates,
    force: "force" in input ? input.force : undefined,
    language,
    ...versions,
    metadata: input.languageContext
      ? { languageContext: input.languageContext }
      : undefined,
  });
  if (runtimeV2Enabled) {
    await dispatchLlmJob(db, queue, { jobId, worker: "guideline" });
  } else {
    await queue.send(message);
  }
  return {
    id: jobId,
    contextHash: snapshot.inputHash,
    cached: false,
    queued: true,
    outcome: "result",
  };
}

export function serializeAnalysis(row: GuidelineAnalysisRow) {
  const analysis = validateGuidelineAnalysisPayload(
    safeParseJson(row.analysis),
  );
  const invalidCompletedAnalysis = row.status === "completed" && !analysis;
  return {
    id: row.id,
    patientId: row.patientId,
    guidelineId: row.guidelineId,
    audience: row.audience,
    contextHash: row.contextHash,
    snapshotId: row.snapshotId,
    language: row.language,
    summary: row.summary,
    sections: analysis
      ? {
          overallAssessment: analysis.overallAssessment,
          complianceScore: analysis.complianceScore,
        }
      : {},
    analysis,
    status: invalidCompletedAnalysis ? "failed" : row.status,
    model: row.model,
    latencyMs: row.latencyMs,
    metadata: safeParseJson(row.metadata),
    generatedAt: toIsoString(row.generatedAt),
    updatedAt: toIsoString(row.updatedAt),
    ...resolveAnalysisReportCompatibility("guideline", row),
    reportManifest: safeParseJson(row.reportManifest),
  };
}

function safeParseJson<T = unknown>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function toIsoString(value: Date | null) {
  if (!value) return null;
  return value.toISOString();
}

function guidelineJobJsonResponse(job: GuidelineScheduleJobResult) {
  return jsonResponse({
    jobId: job.id,
    queued: job.queued,
    cached: job.cached,
    contextHash: job.contextHash,
    outcome: job.outcome,
    ...(job.result === undefined ? {} : { result: job.result }),
  });
}

export async function handleScheduleRecommendationJob(
  context: GuidelineRouteContext,
) {
  ensureAuthorized(context);
  const {
    jobId,
    patientId,
    limit,
    language,
    languageRequest,
    languageRequestSource,
    languageStoredPreference,
    languageEffectiveSource,
    snapshotId,
    snapshotHash,
    force,
  } = await parseJsonBody<{
    jobId?: string;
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
  }>(context.request, {
    jobId: "string?",
    patientId: "string",
    limit: "number?",
    language: "string?",
    languageRequest: "string?",
    languageRequestSource: "string?",
    languageStoredPreference: "string?",
    languageEffectiveSource: "string?",
    snapshotId: "string?",
    snapshotHash: "string?",
    force: "boolean?",
  });
  const languageContext =
    languageRequest ||
    languageRequestSource ||
    languageStoredPreference ||
    languageEffectiveSource
      ? ({
          languageRequest: languageRequest ?? null,
          languageRequestSource: languageRequestSource ?? null,
          languageStoredPreference: languageStoredPreference ?? null,
          languageEffectiveSource: languageEffectiveSource ?? null,
        } satisfies LanguageContext)
      : undefined;
  const snapshot = await resolveScheduledSnapshot(
    context,
    patientId,
    snapshotId,
    snapshotHash,
  );
  if (!snapshot) {
    throw new HttpError(400, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }

  const requestedLimit = limit ?? DEFAULT_RECOMMENDATION_LIMIT;
  const boundedLimit = boundRecommendationLimit(requestedLimit);
  const normalizedLanguage = normalizeQueueLanguage(language);
  const recommendation = recommendationContext(snapshot);
  if (!recommendation) {
    throw new HttpError(409, "Primary condition requires resolution", {
      code: "condition_unresolved",
      expose: true,
    });
  }

  const suppliedJob = await resolveExistingSuppliedGuidelineJob(context, {
    jobId,
    type: "recommendation",
    patientId,
    contextHash: snapshot.inputHash,
    language: normalizedLanguage,
    limit: boundedLimit,
    force: Boolean(force),
    conditionFingerprint: recommendation.conditionFingerprint,
  });
  if (suppliedJob) {
    return guidelineJobJsonResponse(suppliedJob);
  }

  const inFlight = force
    ? null
    : await loadLatestInFlightRecommendationJob(
        context,
        patientId,
        snapshot.inputHash,
        boundedLimit,
        language,
        recommendation.conditionFingerprint,
      );
  if (inFlight) {
    return jsonResponse({
      jobId: inFlight.id,
      queued: false as const,
      cached: false as const,
      contextHash: snapshot.inputHash,
      outcome: "result" as const,
    });
  }

  const existing = force
    ? null
    : await loadLatestRecommendationJob(
        context,
        patientId,
        snapshot.inputHash,
        boundedLimit,
        language,
        recommendation.conditionFingerprint,
      );
  if (existing?.result) {
    return jsonResponse({
      jobId: existing.id,
      queued: false as const,
      cached: true as const,
      contextHash: snapshot.inputHash,
      outcome: resolveGuidelineSchedulingOutcome({ result: existing.result }),
      result: existing.result,
    });
  }
  const job = await createGuidelineJob(context, {
    type: "recommendation",
    jobId,
    patientId,
    limit: boundedLimit,
    snapshot,
    language,
    languageContext,
    force,
  });
  return guidelineJobJsonResponse(job);
}

export async function handleScheduleAnalysisJob(
  context: GuidelineRouteContext,
) {
  ensureAuthorized(context);
  const {
    jobId,
    patientId,
    guidelineId,
    force,
    language,
    audience: rawAudience,
    languageRequest,
    languageRequestSource,
    languageStoredPreference,
    languageEffectiveSource,
    snapshotId,
    snapshotHash,
  } = await parseJsonBody<{
    jobId?: string;
    patientId: string;
    guidelineId: string;
    force?: boolean;
    language?: string;
    audience?: string;
    languageRequest?: string;
    languageRequestSource?: string;
    languageStoredPreference?: string;
    languageEffectiveSource?: string;
    snapshotId?: string;
    snapshotHash?: string;
  }>(context.request, {
    jobId: "string?",
    patientId: "string",
    guidelineId: "string",
    force: "boolean?",
    language: "string?",
    audience: "string?",
    languageRequest: "string?",
    languageRequestSource: "string?",
    languageStoredPreference: "string?",
    languageEffectiveSource: "string?",
    snapshotId: "string?",
    snapshotHash: "string?",
  });
  const languageContext =
    languageRequest ||
    languageRequestSource ||
    languageStoredPreference ||
    languageEffectiveSource
      ? ({
          languageRequest: languageRequest ?? null,
          languageRequestSource: languageRequestSource ?? null,
          languageStoredPreference: languageStoredPreference ?? null,
          languageEffectiveSource: languageEffectiveSource ?? null,
        } satisfies LanguageContext)
      : undefined;
  const audience = normalizeGuidelineAudience(rawAudience);
  const versions = getRequestedAnalysisReportVersions(context.env, "guideline");
  if (!resolveGuidelineContent(guidelineId)) {
    throw new HttpError(400, "Unknown guideline identifier", {
      code: "guideline_unknown",
      expose: true,
    });
  }

  const snapshot = await resolveScheduledSnapshot(
    context,
    patientId,
    snapshotId,
    snapshotHash,
  );
  if (!snapshot) {
    throw new HttpError(400, "No context snapshot available for patient", {
      code: "snapshot_missing",
      expose: true,
    });
  }

  const forceFlag = Boolean(force);
  const normalizedLanguage = normalizeQueueLanguage(language);

  const suppliedJob = await resolveExistingSuppliedGuidelineJob(context, {
    jobId,
    type: "analysis",
    patientId,
    guidelineId,
    audience,
    contextHash: snapshot.inputHash,
    language: normalizedLanguage,
    force: forceFlag,
  });
  if (suppliedJob) {
    return guidelineJobJsonResponse(suppliedJob);
  }

  if (!forceFlag) {
    const completedJob = await loadLatestCompletedAnalysisJob(context, {
      patientId,
      guidelineId,
      contextHash: snapshot.inputHash,
      language,
      audience,
      versions,
    });
    if (completedJob?.result) {
      return jsonResponse({
        jobId: completedJob.id,
        queued: false as const,
        cached: true as const,
        contextHash: snapshot.inputHash,
        result: completedJob.result,
      });
    }

    const existingRun = await loadAnalysisRun(
      context,
      patientId,
      guidelineId,
      snapshot.inputHash,
      language,
      audience,
      versions,
    );
    if (existingRun?.status === "completed") {
      return jsonResponse({
        jobId: existingRun.id,
        queued: false as const,
        cached: true as const,
        contextHash: snapshot.inputHash,
        result: serializeAnalysis(existingRun),
      });
    }
  }

  const inFlight = await loadLatestInFlightAnalysisJob(context, {
    patientId,
    guidelineId,
    contextHash: snapshot.inputHash,
    language,
    force: forceFlag,
    audience,
    versions,
  });
  if (inFlight) {
    return jsonResponse({
      jobId: inFlight.id,
      queued: false as const,
      cached: false as const,
      contextHash: snapshot.inputHash,
    });
  }

  const job = await createGuidelineJob(context, {
    type: "analysis",
    jobId,
    patientId,
    guidelineId,
    audience,
    snapshot,
    force: forceFlag,
    language,
    languageContext,
  });
  return guidelineJobJsonResponse(job);
}
