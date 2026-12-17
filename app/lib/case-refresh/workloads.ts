import { DEFAULT_SECOND_OPINION_HASH } from "@workers/second-opinion/queue-payload";
import {
  type LineagePin,
  requireSnapshotLineage,
} from "@workers/shared/analysis-lineage";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import {
  createNewLlmJob,
  resumeLegacyCaseRefreshJob,
} from "@workers/shared/llm-jobs/runtime";
import { eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import { MTB_PROMPT_VERSIONS } from "~/lib/analysis-report/mtb-result";
import type * as schema from "~/lib/database/schema";
import {
  aiTasks,
  guidelineAnalysisRuns,
  guidelineJobs,
  molecularTumorBoardReports,
  secondOpinionReports,
  trialMatchingJobs,
  trialSearchPdfs,
} from "~/lib/database/schema";
import {
  getSnapshotConditionLabel,
  parsePatientSnapshotMetadata,
} from "~/lib/documents/metadata-contracts";
import { AUTOMATIC_GUIDELINE_CANDIDATE_LIMIT } from "~/lib/guidelines/automatic-selection";
import type { LanguageCode } from "~/lib/i18n/types";
import {
  readCaseRecommendationJob,
  resolvePatientGuidelineSelection,
} from "~/lib/services/guideline-selection.server";
import {
  deriveTumorBoardInputHash,
  getTumorBoardSources,
  MOLECULAR_TUMOR_BOARD_TASK_TYPE,
} from "~/lib/services/molecular-tumor-board.server";
import { writeTumorBoardSourcePackage } from "~/lib/services/molecular-tumor-board-source-package.server";
import { TumorBoardSourceUnavailable } from "~/lib/services/tumor-board-source-text.server";
import { caseExecutionKey } from "./execution";
import { mapCaseRefreshFailure } from "./failures";
import type {
  CaseRefreshReviewReason,
  CaseRefreshWorkType,
  PhiSafeFailure,
} from "./types";

type Database = DrizzleD1Database<typeof schema>;

export type WorkloadContext = {
  db: Database;
  env: Env;
  patientId: string;
  snapshotId: string;
  snapshotHash: string;
  snapshotMetadata: string | null;
  /** Null identifies a pre-manifest accepted planning command with unknown sources. */
  analysisLineage?: LineagePin | null;
  refreshItemId: string;
  executionGeneration?: number;
  requestedBy: string | null;
  billingOwnerId: string;
  releaseSetId: string;
  policyVersion: string;
  language: LanguageCode;
  contract: {
    model: string;
    promptVersion: number;
    schemaVersion: number;
  };
};

export type WorkloadDispatchResult =
  | { status: "queued"; canonicalJobId: string }
  | { status: "not_applicable"; reason: string }
  | { status: "review_required"; reason: CaseRefreshReviewReason };

export type WorkloadDefinition = {
  workType: CaseRefreshWorkType;
  worker:
    | "guideline"
    | "second-opinion"
    | "trial-matcher"
    | "molecular-tumor-board";
  jobType: string;
  dependencies: readonly CaseRefreshWorkType[];
  admissionWeight: number;
  requiresPdf: boolean;
  ownerTable: string;
  resolveQueue(env: Env): Queue | undefined;
  isApplicable(context: WorkloadContext): Promise<boolean>;
  dispatch(context: WorkloadContext): Promise<WorkloadDispatchResult>;
  resolveResult(
    db: Database,
    canonicalJobId: string,
  ): Promise<{ resultArtifactId: string | null; pdfKey: string | null }>;
  validateResult(input: {
    resultArtifactId: string | null;
    pdfKey: string | null;
  }): boolean;
  mapFailure(input: {
    error: unknown;
    phase: string;
    attempt: number;
    retryable: boolean;
  }): Promise<PhiSafeFailure>;
};

function workloadLineage(context: WorkloadContext) {
  if (context.analysisLineage !== undefined) return context.analysisLineage;
  return requireSnapshotLineage(context.patientId, {
    inputHash: context.snapshotHash,
    metadata: context.snapshotMetadata,
  });
}

function generationKey(context: WorkloadContext): string {
  return caseExecutionKey(
    context.refreshItemId,
    context.executionGeneration ?? 1,
  );
}

function alwaysApplicable(): Promise<boolean> {
  return Promise.resolve(true);
}

async function createCanonicalJob(
  context: WorkloadContext,
  definition: WorkloadDefinition,
  input: { id: string; payload: Record<string, unknown>; legacyTable: string },
): Promise<WorkloadDispatchResult> {
  const queue = definition.resolveQueue(context.env);
  if (!queue) throw new Error("case_refresh_workload_queue_missing");
  const now = new Date();
  const createJob =
    context.analysisLineage === null && input.payload.analysisLineage === null
      ? resumeLegacyCaseRefreshJob
      : createNewLlmJob;
  await createJob(context.db, {
    id: input.id,
    worker: definition.worker,
    jobType: definition.jobType,
    patientId: context.patientId,
    requestedBy: context.requestedBy,
    priority: "background",
    traceId: crypto.randomUUID(),
    idempotencyKey: generationKey(context),
    requestKey: context.refreshItemId,
    payload: input.payload,
    promptVersion: context.contract.promptVersion,
    schemaVersion: context.contract.schemaVersion,
    refreshItemId: context.refreshItemId,
    ownerKind: context.requestedBy ? "initiating_actor" : "system",
    ownerId: context.billingOwnerId,
    releaseSetId: context.releaseSetId,
    policyVersion: context.policyVersion,
    availableAt: now,
    queuedAt: now,
    legacyTable: input.legacyTable,
    legacyJobId: input.id,
    createdAt: now,
    updatedAt: now,
  });
  await dispatchLlmJob(
    context.db,
    queue,
    { jobId: input.id, worker: definition.worker },
    { nowMs: now.getTime() },
  );
  return { status: "queued", canonicalJobId: input.id };
}

async function reserveGuidelineOwner(
  context: WorkloadContext,
  values: typeof guidelineJobs.$inferInsert,
) {
  const [owner] = await context.db
    .insert(guidelineJobs)
    .values(values)
    .onConflictDoNothing()
    .returning({ id: guidelineJobs.id });
  if (owner) return owner.id;
  const row = await context.db.query.guidelineJobs.findFirst({
    where: eq(guidelineJobs.generationKey, generationKey(context)),
  });
  if (
    !row ||
    row.patientId !== context.patientId ||
    row.status !== "queued" ||
    row.payload !== values.payload ||
    row.type !== values.type
  ) {
    throw new Error("case_refresh_guideline_generation_conflict");
  }
  return row.id;
}

async function dispatchGuidelineRecommendation(
  context: WorkloadContext,
): Promise<WorkloadDispatchResult> {
  const definition = WORKLOAD_DEFINITIONS.guideline_recommendation;
  const jobId = crypto.randomUUID();
  const now = new Date();
  const metadata = parsePatientSnapshotMetadata(context.snapshotMetadata);
  const payload = {
    type: "recommendation",
    patientId: context.patientId,
    snapshotId: context.snapshotId,
    contextHash: context.snapshotHash,
    language: context.language,
    audience: "patient",
    limit: AUTOMATIC_GUIDELINE_CANDIDATE_LIMIT,
    force: true,
    recommendationContractVersion: 2,
    condition: metadata?.condition,
    conditionFingerprint: metadata?.condition?.conditionFingerprint,
    conditionCandidates: metadata?.conditionCandidates,
  };
  const ownerId = await reserveGuidelineOwner(context, {
    id: jobId,
    type: "recommendation",
    patientId: context.patientId,
    audience: "patient",
    contextHash: context.snapshotHash,
    language: context.language,
    promptVersion: context.contract.promptVersion,
    schemaVersion: context.contract.schemaVersion,
    generationKey: generationKey(context),
    status: "queued",
    attempts: 0,
    maxAttempts: 3,
    payload: JSON.stringify(payload),
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  return createCanonicalJob(context, definition, {
    id: ownerId,
    payload,
    legacyTable: "guideline_jobs",
  });
}

async function dispatchGuidelineAnalysis(
  context: WorkloadContext,
): Promise<WorkloadDispatchResult> {
  const selection = await resolvePatientGuidelineSelection(
    context.db,
    context.patientId,
    context.language,
    context.snapshotHash,
    await readCaseRecommendationJob(context.db, context.refreshItemId),
  );
  if (!selection.guidelineId) {
    if (selection.state !== "review_required")
      throw new Error("guideline_recommendation_unavailable");
    return {
      status: "review_required",
      reason: "guideline_selection_required",
    };
  }
  const definition = WORKLOAD_DEFINITIONS.guideline_analysis;
  const jobId = crypto.randomUUID();
  const now = new Date();
  const payload = {
    analysisLineage: workloadLineage(context),
    type: "analysis",
    patientId: context.patientId,
    guidelineId: selection.guidelineId,
    guidelineSelection: {
      policyVersion: 1,
      source: selection.source,
      recommendationJobId: selection.recommendationJobId,
      confidence: selection.confidence,
    },
    audience: "patient",
    snapshotId: context.snapshotId,
    contextHash: context.snapshotHash,
    language: context.language,
    force: true,
  };
  const ownerId = await reserveGuidelineOwner(context, {
    id: jobId,
    type: "analysis",
    patientId: context.patientId,
    guidelineId: selection.guidelineId,
    audience: "patient",
    contextHash: context.snapshotHash,
    language: context.language,
    promptVersion: context.contract.promptVersion,
    schemaVersion: context.contract.schemaVersion,
    generationKey: generationKey(context),
    status: "queued",
    attempts: 0,
    maxAttempts: 3,
    payload: JSON.stringify(payload),
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  return createCanonicalJob(context, definition, {
    id: ownerId,
    payload,
    legacyTable: "guideline_jobs",
  });
}

async function dispatchSecondOpinion(
  context: WorkloadContext,
): Promise<WorkloadDispatchResult> {
  const condition = getSnapshotConditionLabel(context.snapshotMetadata);
  if (!condition) {
    return { status: "review_required", reason: "missing_condition_evidence" };
  }
  const definition = WORKLOAD_DEFINITIONS.second_opinion;
  const jobId = crypto.randomUUID();
  const now = new Date();
  const payload = {
    analysisLineage: workloadLineage(context),
    patientId: context.patientId,
    guidelineId: condition,
    snapshotId: context.snapshotId,
    releaseSetId: context.releaseSetId,
    policyVersion: context.policyVersion,
    contextHash: context.snapshotHash,
    questionHash: DEFAULT_SECOND_OPINION_HASH,
    language: context.language,
    force: true,
  };
  const ownerId = await reserveGuidelineOwner(context, {
    id: jobId,
    type: "second-opinion",
    patientId: context.patientId,
    guidelineId: condition,
    audience: "patient",
    contextHash: context.snapshotHash,
    questionHash: DEFAULT_SECOND_OPINION_HASH,
    language: context.language,
    promptVersion: context.contract.promptVersion,
    schemaVersion: context.contract.schemaVersion,
    generationKey: generationKey(context),
    status: "queued",
    attempts: 0,
    maxAttempts: 3,
    payload: JSON.stringify(payload),
    queuedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  return createCanonicalJob(context, definition, {
    id: ownerId,
    payload,
    legacyTable: "guideline_jobs",
  });
}

async function dispatchTrialAssessment(
  context: WorkloadContext,
): Promise<WorkloadDispatchResult> {
  const definition = WORKLOAD_DEFINITIONS.trial_candidate_assessment;
  const jobId = crypto.randomUUID();
  const now = new Date();
  const payload = {
    analysisLineage: workloadLineage(context),
    patientId: context.patientId,
    requestedBy: context.billingOwnerId,
    snapshotId: context.snapshotId,
    contextHash: context.snapshotHash,
    assessmentLimit: 100,
    language: context.language,
    force: true,
  };
  const [created] = await context.db
    .insert(trialMatchingJobs)
    .values({
      id: jobId,
      patientId: context.patientId,
      requestedBy: context.billingOwnerId,
      snapshotId: context.snapshotId,
      contextHash: context.snapshotHash,
      language: context.language,
      promptVersion: context.contract.promptVersion,
      schemaVersion: context.contract.schemaVersion,
      generationKey: generationKey(context),
      assessmentLimit: 100,
      status: "queued",
      traceId: crypto.randomUUID(),
      queuedAt: now,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing()
    .returning({ id: trialMatchingJobs.id });
  let ownerId = created?.id;
  if (!ownerId) {
    const existing = await context.db.query.trialMatchingJobs.findFirst({
      where: eq(trialMatchingJobs.generationKey, generationKey(context)),
    });
    if (
      !existing ||
      existing.patientId !== context.patientId ||
      existing.snapshotId !== context.snapshotId ||
      existing.contextHash !== context.snapshotHash ||
      existing.status !== "queued"
    )
      throw new Error("case_refresh_trial_generation_conflict");
    ownerId = existing.id;
  }
  return createCanonicalJob(context, definition, {
    id: ownerId,
    payload,
    legacyTable: "trial_matching_jobs",
  });
}

async function dispatchMolecularTumorBoard(
  context: WorkloadContext,
): Promise<WorkloadDispatchResult> {
  let sources: Awaited<ReturnType<typeof getTumorBoardSources>>;
  try {
    sources = await getTumorBoardSources(context.patientId, {
      snapshotId: context.snapshotId,
      snapshotHash: context.snapshotHash,
    });
  } catch (error) {
    if (!(error instanceof TumorBoardSourceUnavailable)) throw error;
    return {
      status: "review_required",
      reason: "molecular_tumor_board_sources_unreadable",
    };
  }
  if (!sources.pathologyReport || !sources.genomicsReport) {
    return {
      status: "not_applicable",
      reason: "molecular_tumor_board_sources_missing",
    };
  }
  const definition = WORKLOAD_DEFINITIONS.molecular_tumor_board;
  const jobId = crypto.randomUUID();
  const now = new Date();
  const googleSearch =
    context.contract.promptVersion >= MTB_PROMPT_VERSIONS.grounded;
  const inputHash = await deriveTumorBoardInputHash({
    sourceIdentity: [
      sources.pathologyReport.documentId,
      sources.pathologyReport.documentInsightId,
      sources.genomicsReport.documentId,
      sources.genomicsReport.documentInsightId,
    ],
    pathologyText: sources.pathologyReport.extractedText,
    genomicsText: sources.genomicsReport.extractedText,
    googleSearch,
    agent: context.contract.model,
    language: context.language,
    promptVersion: context.contract.promptVersion,
    schemaVersion: context.contract.schemaVersion,
  });
  const sourcePackage = await writeTumorBoardSourcePackage(context.env, {
    patientId: context.patientId,
    inputHash,
    sources,
    snapshotId: context.snapshotId,
    snapshotHash: context.snapshotHash,
  });
  const payload = {
    sourcePackage,
    googleSearch,
    snapshotId: context.snapshotId,
    snapshotHash: context.snapshotHash,
    agent: context.contract.model,
    promptVersion: context.contract.promptVersion,
    schemaVersion: context.contract.schemaVersion,
    language: context.language,
    sourceDocuments: {
      pathologyDocumentId: sources.pathologyReport.documentId,
      genomicsDocumentId: sources.genomicsReport.documentId,
    },
  };
  const [createdTask] = await context.db
    .insert(aiTasks)
    .values({
      id: jobId,
      patientId: context.patientId,
      taskType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
      status: "queued",
      priority: "background",
      attempts: 0,
      // Content identity is shared by reports; execution identity belongs to
      // this refresh generation, including when the source documents are unchanged.
      idempotencyKey: generationKey(context),
      payload: JSON.stringify(payload),
      traceId: crypto.randomUUID(),
      queuedAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing()
    .returning({ id: aiTasks.id });
  let ownerId = createdTask?.id;
  if (!ownerId) {
    const existing = await context.db.query.aiTasks.findFirst({
      where: eq(aiTasks.idempotencyKey, generationKey(context)),
    });
    if (
      !existing ||
      existing.patientId !== context.patientId ||
      existing.taskType !== MOLECULAR_TUMOR_BOARD_TASK_TYPE ||
      existing.status !== "queued" ||
      existing.payload !== JSON.stringify(payload)
    )
      throw new Error("case_refresh_mtb_generation_conflict");
    ownerId = existing.id;
  }
  const [createdReport] = await context.db
    .insert(molecularTumorBoardReports)
    .values({
      id: ownerId,
      patientId: context.patientId,
      pathologyDocumentId: sources.pathologyReport.documentId,
      genomicsDocumentId: sources.genomicsReport.documentId,
      inputHash,
      status: "queued",
      agent: context.contract.model,
      language: context.language,
      promptVersion: context.contract.promptVersion,
      schemaVersion: context.contract.schemaVersion,
      generationKey: generationKey(context),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing()
    .returning({ id: molecularTumorBoardReports.id });
  if (!createdReport) {
    const existing =
      await context.db.query.molecularTumorBoardReports.findFirst({
        where: eq(molecularTumorBoardReports.id, ownerId),
      });
    if (
      !existing ||
      existing.patientId !== context.patientId ||
      existing.status !== "queued" ||
      existing.inputHash !== inputHash ||
      existing.generationKey !== generationKey(context)
    )
      throw new Error("case_refresh_mtb_report_conflict");
  }
  return createCanonicalJob(context, definition, {
    id: ownerId,
    payload,
    legacyTable: "ai_tasks",
  });
}

function validateWithPdf(input: {
  resultArtifactId: string | null;
  pdfKey: string | null;
}): boolean {
  return Boolean(input.resultArtifactId && input.pdfKey);
}

function validateWithoutPdf(input: {
  resultArtifactId: string | null;
}): boolean {
  return Boolean(input.resultArtifactId);
}

async function resolveGuidelineJobResult(db: Database, canonicalJobId: string) {
  const job = await db.query.guidelineJobs.findFirst({
    columns: {
      id: true,
      type: true,
      resultId: true,
      pdfKey: true,
      result: true,
    },
    where: eq(guidelineJobs.id, canonicalJobId),
  });
  if (job?.type === "analysis" && job.resultId) {
    const analysis = await db.query.guidelineAnalysisRuns.findFirst({
      columns: { id: true, status: true, analysis: true, pdfKey: true },
      where: eq(guidelineAnalysisRuns.id, job.resultId),
    });
    return {
      resultArtifactId:
        analysis?.status === "completed" && analysis.analysis
          ? analysis.id
          : null,
      pdfKey: analysis?.pdfKey ?? null,
    };
  }
  return {
    resultArtifactId: job?.resultId ?? (job?.result ? job.id : null),
    pdfKey: job?.pdfKey ?? null,
  };
}

async function resolveSecondOpinionResult(
  db: Database,
  canonicalJobId: string,
) {
  const job = await db.query.guidelineJobs.findFirst({
    columns: { resultId: true },
    where: eq(guidelineJobs.id, canonicalJobId),
  });
  const report = job?.resultId
    ? await db.query.secondOpinionReports.findFirst({
        columns: { id: true, pdfKey: true },
        where: eq(secondOpinionReports.id, job.resultId),
      })
    : null;
  return {
    resultArtifactId: report?.id ?? null,
    pdfKey: report?.pdfKey ?? null,
  };
}

async function resolveTrialResult(db: Database, canonicalJobId: string) {
  const pdf = await db.query.trialSearchPdfs.findFirst({
    columns: { id: true, pdfKey: true },
    where: eq(trialSearchPdfs.id, canonicalJobId),
  });
  return {
    resultArtifactId: pdf?.id ?? canonicalJobId,
    pdfKey: pdf?.pdfKey ?? null,
  };
}

async function resolveMtbResult(db: Database, canonicalJobId: string) {
  const report = await db.query.molecularTumorBoardReports.findFirst({
    columns: { id: true, pdfKey: true, reportMarkdown: true },
    where: eq(molecularTumorBoardReports.id, canonicalJobId),
  });
  return {
    resultArtifactId: report?.reportMarkdown ? report.id : null,
    pdfKey: report?.pdfKey ?? null,
  };
}

export const WORKLOAD_DEFINITIONS = {
  guideline_recommendation: {
    workType: "guideline_recommendation",
    worker: "guideline",
    jobType: "recommendation",
    dependencies: [],
    admissionWeight: 1,
    requiresPdf: false,
    ownerTable: "guideline_jobs",
    resolveQueue: (env) => env.GUIDELINE_QUEUE,
    isApplicable: alwaysApplicable,
    dispatch: dispatchGuidelineRecommendation,
    resolveResult: resolveGuidelineJobResult,
    validateResult: validateWithoutPdf,
    mapFailure: mapCaseRefreshFailure,
  },
  guideline_analysis: {
    workType: "guideline_analysis",
    worker: "guideline",
    jobType: "analysis",
    dependencies: ["guideline_recommendation"],
    admissionWeight: 2,
    requiresPdf: true,
    ownerTable: "guideline_analysis_runs",
    resolveQueue: (env) => env.GUIDELINE_QUEUE,
    isApplicable: alwaysApplicable,
    dispatch: dispatchGuidelineAnalysis,
    resolveResult: resolveGuidelineJobResult,
    validateResult: validateWithPdf,
    mapFailure: mapCaseRefreshFailure,
  },
  second_opinion: {
    workType: "second_opinion",
    worker: "second-opinion",
    jobType: "second-opinion",
    dependencies: [],
    admissionWeight: 3,
    requiresPdf: true,
    ownerTable: "second_opinion_reports",
    resolveQueue: (env) => env.SECOND_OPINION_QUEUE,
    isApplicable: alwaysApplicable,
    dispatch: dispatchSecondOpinion,
    resolveResult: resolveSecondOpinionResult,
    validateResult: validateWithPdf,
    mapFailure: mapCaseRefreshFailure,
  },
  trial_candidate_assessment: {
    workType: "trial_candidate_assessment",
    worker: "trial-matcher",
    jobType: "trial-matching",
    dependencies: [],
    admissionWeight: 5,
    requiresPdf: true,
    ownerTable: "trial_matching_jobs",
    resolveQueue: (env) => env.TRIAL_MATCHING_QUEUE,
    isApplicable: alwaysApplicable,
    dispatch: dispatchTrialAssessment,
    resolveResult: resolveTrialResult,
    validateResult: validateWithPdf,
    mapFailure: mapCaseRefreshFailure,
  },
  molecular_tumor_board: {
    workType: "molecular_tumor_board",
    worker: "molecular-tumor-board",
    jobType: "molecular_tumor_board",
    dependencies: [],
    admissionWeight: 4,
    requiresPdf: true,
    ownerTable: "molecular_tumor_board_reports",
    resolveQueue: (env) => env.MOLECULAR_TUMOR_BOARD_QUEUE,
    isApplicable: alwaysApplicable,
    dispatch: dispatchMolecularTumorBoard,
    resolveResult: resolveMtbResult,
    validateResult: validateWithPdf,
    mapFailure: mapCaseRefreshFailure,
  },
} as const satisfies Record<CaseRefreshWorkType, WorkloadDefinition>;

export function getWorkloadDefinition(
  workType: CaseRefreshWorkType,
): WorkloadDefinition {
  return WORKLOAD_DEFINITIONS[workType];
}
