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
import { and, eq, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import type * as schema from "~/lib/database/schema";
import {
  aiTasks,
  caseRefreshDependencies,
  caseRefreshes,
  caseRefreshItems,
  guidelineAnalysisRuns,
  guidelineJobs,
  llmJobs,
  molecularTumorBoardReports,
  releaseContracts,
  secondOpinionReports,
  trialMatchingJobs,
  trialSearchPdfs,
} from "~/lib/database/schema";
import { parsePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { AUTOMATIC_GUIDELINE_CANDIDATE_LIMIT } from "~/lib/guidelines/automatic-selection";
import type { LanguageCode } from "~/lib/i18n/types";
import { resolvePatientGuidelineSelection } from "~/lib/services/guideline-selection.server";
import {
  deriveTumorBoardInputHash,
  getTumorBoardSources,
  MOLECULAR_TUMOR_BOARD_TASK_TYPE,
} from "~/lib/services/molecular-tumor-board.server";
import { writeTumorBoardSourcePackage } from "~/lib/services/molecular-tumor-board-source-package.server";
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
  const base = `case-refresh-item:${context.refreshItemId}`;
  return (context.executionGeneration ?? 1) > 1
    ? `${base}:generation:${context.executionGeneration}`
    : base;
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
  await context.db.insert(guidelineJobs).values({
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
    id: jobId,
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
  await context.db.insert(guidelineJobs).values({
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
    id: jobId,
    payload,
    legacyTable: "guideline_jobs",
  });
}

async function dispatchSecondOpinion(
  context: WorkloadContext,
): Promise<WorkloadDispatchResult> {
  const [prerequisite] = await context.db
    .select({ item: caseRefreshItems, refresh: caseRefreshes })
    .from(caseRefreshDependencies)
    .innerJoin(
      caseRefreshItems,
      eq(caseRefreshItems.id, caseRefreshDependencies.prerequisiteItemId),
    )
    .innerJoin(caseRefreshes, eq(caseRefreshes.id, caseRefreshItems.refreshId))
    .where(
      and(
        eq(caseRefreshDependencies.itemId, context.refreshItemId),
        eq(caseRefreshItems.workType, "guideline_analysis"),
        eq(caseRefreshDependencies.refreshId, caseRefreshes.id),
        sql`EXISTS (SELECT 1 FROM case_refresh_items dependent WHERE dependent.id=${context.refreshItemId} AND dependent.refresh_id=${caseRefreshes.id} AND dependent.work_type='second_opinion')`,
      ),
    )
    .limit(1);
  if (
    prerequisite?.item.status !== "completed" ||
    !prerequisite.item.resultArtifactId ||
    !prerequisite.item.canonicalJobId
  ) {
    return { status: "review_required", reason: "guideline_analysis_missing" };
  }
  const [analysis, contract, job, guidelineJob] = await Promise.all([
    context.db.query.guidelineAnalysisRuns.findFirst({
      where: eq(guidelineAnalysisRuns.id, prerequisite.item.resultArtifactId),
    }),
    context.db.query.releaseContracts.findFirst({
      where: and(
        eq(releaseContracts.releaseSetId, context.releaseSetId),
        eq(releaseContracts.reportFamily, "guideline_analysis"),
      ),
    }),
    context.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, prerequisite.item.canonicalJobId),
    }),
    context.db.query.guidelineJobs.findFirst({
      where: eq(guidelineJobs.id, prerequisite.item.canonicalJobId),
    }),
  ]);
  if (
    !analysis ||
    !contract ||
    !job ||
    !guidelineJob ||
    prerequisite.refresh.patientId !== context.patientId ||
    prerequisite.refresh.snapshotId !== context.snapshotId ||
    prerequisite.refresh.releaseSetId !== context.releaseSetId ||
    job.status !== "completed" ||
    job.resultRef !== analysis.id ||
    job.refreshItemId !== prerequisite.item.id ||
    job.releaseSetId !== context.releaseSetId ||
    job.policyVersion !== contract.policyVersion ||
    job.promptVersion !== contract.promptVersion ||
    job.schemaVersion !== contract.schemaVersion ||
    guidelineJob.resultId !== analysis.id ||
    guidelineJob.guidelineId !== analysis.guidelineId ||
    analysis.patientId !== context.patientId ||
    analysis.snapshotId !== context.snapshotId ||
    analysis.contextHash !== context.snapshotHash ||
    analysis.language !== context.language ||
    analysis.status !== "completed" ||
    !analysis.analysis ||
    analysis.promptVersion !== contract.promptVersion ||
    analysis.schemaVersion !== contract.schemaVersion ||
    analysis.model !== contract.model
  ) {
    throw new Error("case_refresh_prerequisite_identity_mismatch");
  }
  const definition = WORKLOAD_DEFINITIONS.second_opinion;
  const jobId = crypto.randomUUID();
  const now = new Date();
  const payload = {
    analysisLineage: workloadLineage(context),
    patientId: context.patientId,
    guidelineId: analysis.guidelineId,
    analysisRunId: analysis.id,
    analysisVersions: {
      promptVersion: contract.promptVersion,
      schemaVersion: contract.schemaVersion,
    },
    snapshotId: context.snapshotId,
    releaseSetId: context.releaseSetId,
    policyVersion: context.policyVersion,
    contextHash: context.snapshotHash,
    questionHash: DEFAULT_SECOND_OPINION_HASH,
    language: context.language,
    force: true,
  };
  await context.db.insert(guidelineJobs).values({
    id: jobId,
    type: "second-opinion",
    patientId: context.patientId,
    guidelineId: analysis.guidelineId,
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
    id: jobId,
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
  await context.db.insert(trialMatchingJobs).values({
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
  });
  return createCanonicalJob(context, definition, {
    id: jobId,
    payload,
    legacyTable: "trial_matching_jobs",
  });
}

async function dispatchMolecularTumorBoard(
  context: WorkloadContext,
): Promise<WorkloadDispatchResult> {
  const sources = await getTumorBoardSources(context.patientId, {
    snapshotId: context.snapshotId,
    snapshotHash: context.snapshotHash,
  });
  if (!sources.pathologyReport || !sources.genomicsReport) {
    return {
      status: "not_applicable",
      reason: "molecular_tumor_board_sources_missing",
    };
  }
  const definition = WORKLOAD_DEFINITIONS.molecular_tumor_board;
  const jobId = crypto.randomUUID();
  const now = new Date();
  const inputHash = await deriveTumorBoardInputHash({
    sourceIdentity: [
      sources.pathologyReport.documentId,
      sources.pathologyReport.documentInsightId,
      sources.genomicsReport.documentId,
      sources.genomicsReport.documentInsightId,
    ],
    pathologyText: sources.pathologyReport.extractedText,
    genomicsText: sources.genomicsReport.extractedText,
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
  await context.db.insert(aiTasks).values({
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
  });
  await context.db.insert(molecularTumorBoardReports).values({
    id: jobId,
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
  });
  return createCanonicalJob(context, definition, {
    id: jobId,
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
    dependencies: ["guideline_analysis"],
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
