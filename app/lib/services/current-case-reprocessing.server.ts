import { and, eq, gt, like, notLike, sql } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  documentProcessingJobs,
  documents,
  patientProfiles,
  runAllRuns,
  trialMatchingJobs,
  user,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE, isLanguageCode } from "~/lib/i18n/config";
import { enqueueDocumentRetry } from "~/lib/services/document-actions.server";
import { getTumorBoardSources } from "~/lib/services/molecular-tumor-board.server";
import {
  type StartRunAllResult,
  startProxyPatientRunAll,
} from "~/lib/services/run-all-orchestrator.server";
import { triggerTrialMatchingJob } from "~/lib/services/trial-matching.worker.server";

const MAX_BATCH_SIZE = 5;
const BATCH_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,79}$/u;

type ReprocessingCandidate = {
  patientId: string;
  preferredLanguage: string | null;
};

type FailedDocumentCandidate = {
  documentId: string;
  patientId: string;
  language: string;
};

type CaseReprocessingDependencies = {
  listCandidates: (
    cursor: string,
    limit: number,
  ) => Promise<ReprocessingCandidate[]>;
  adminExists: (adminUserId: string) => Promise<boolean>;
  existingRunStatus: (runId: string) => Promise<string | null>;
  startRun: (
    candidate: ReprocessingCandidate,
    input: { adminUserId: string; recoverySourceId: string },
    env: Env,
  ) => Promise<StartRunAllResult>;
};

type FailedDocumentReprocessingDependencies = {
  adminExists: (adminUserId: string) => Promise<boolean>;
  listCandidates: (
    cursor: string,
    limit: number,
  ) => Promise<FailedDocumentCandidate[]>;
  retryDocument: (
    candidate: FailedDocumentCandidate,
    adminUserId: string,
    env: Env,
  ) => Promise<void>;
};

export type CurrentCaseReprocessingReport = {
  mode: "dry-run" | "write";
  batchId: string;
  candidateCount: number;
  startedCount: number;
  alreadyScheduledCount: number;
  ambiguousCount: number;
  retryableFailureCount: number;
  issues: Array<{ patientId: string; code: string }>;
  nextCursor: string | null;
};

export type FailedTrialReprocessingReport = {
  mode: "dry-run" | "write";
  batchId: string;
  candidateCount: number;
  startedCount: number;
  alreadyScheduledCount: number;
  retryableFailureCount: number;
  issues: Array<{ patientId: string; code: string }>;
  nextCursor: string | null;
};

export type FailedDocumentReprocessingReport = {
  mode: "dry-run" | "write";
  batchId: string;
  candidateCount: number;
  startedCount: number;
  alreadyScheduledCount: number;
  retryableFailureCount: number;
  issues: Array<{ patientId: string; code: string }>;
  nextCursor: string | null;
};

function boundedLimit(limit: number | undefined): number {
  if (!Number.isSafeInteger(limit) || !limit || limit < 1) {
    return MAX_BATCH_SIZE;
  }
  return Math.min(limit, MAX_BATCH_SIZE);
}

function recoverySourceId(batchId: string, patientId: string): string {
  return `case-refresh:${batchId}:${patientId}`;
}

function recoveryRunId(sourceId: string): string {
  return `rework:v3:run-all:${sourceId}`;
}

const productionDependencies: CaseReprocessingDependencies = {
  async listCandidates(cursor, limit) {
    return db
      .select({
        patientId: patientProfiles.patientId,
        preferredLanguage: patientProfiles.preferredLanguage,
      })
      .from(patientProfiles)
      .where(
        and(
          gt(patientProfiles.patientId, cursor),
          sql`exists (
            select 1 from ${documents}
            where ${documents.patientId} = ${patientProfiles.patientId}
              and ${documents.status} = 'ready'
          )`,
        ),
      )
      .orderBy(patientProfiles.patientId)
      .limit(limit);
  },
  async adminExists(adminUserId) {
    const record = await db.query.user.findFirst({
      columns: { id: true },
      where: and(eq(user.id, adminUserId), eq(user.role, "admin")),
    });
    return Boolean(record);
  },
  async existingRunStatus(runId) {
    const run = await db.query.runAllRuns.findFirst({
      columns: { status: true },
      where: eq(runAllRuns.id, runId),
    });
    return run?.status ?? null;
  },
  async startRun(candidate, input, env) {
    const sources = await getTumorBoardSources(candidate.patientId);
    return startProxyPatientRunAll(env, {
      patientId: candidate.patientId,
      requestedBy: input.adminUserId,
      billingUserId: input.adminUserId,
      userRole: "admin",
      language: isLanguageCode(candidate.preferredLanguage)
        ? candidate.preferredLanguage
        : DEFAULT_LANGUAGE,
      sources,
      recovery: { sourceArtifactId: input.recoverySourceId },
    });
  },
};

const productionDocumentDependencies: FailedDocumentReprocessingDependencies = {
  adminExists: productionDependencies.adminExists,
  async listCandidates(cursor, limit) {
    return db
      .select({
        documentId: documents.id,
        patientId: documents.patientId,
        language: documents.language,
      })
      .from(documents)
      .where(
        and(
          eq(documents.status, "failed"),
          gt(documents.id, cursor),
          sql`not exists (
              select 1 from ${documentProcessingJobs}
              where ${documentProcessingJobs.documentId} = ${documents.id}
                and ${documentProcessingJobs.status} in ('queued', 'processing')
            )`,
        ),
      )
      .orderBy(documents.id)
      .limit(limit);
  },
  async retryDocument(candidate, adminUserId, env) {
    await enqueueDocumentRetry({
      patientId: candidate.patientId,
      documentId: candidate.documentId,
      actorId: adminUserId,
      env,
      languageOverride: isLanguageCode(candidate.language)
        ? candidate.language
        : DEFAULT_LANGUAGE,
    });
  },
};

export async function runCurrentCaseReprocessingBatch(
  env: Env,
  options: {
    write?: boolean;
    batchId: string;
    adminUserId: string;
    cursor?: string;
    limit?: number;
  },
  dependencies: CaseReprocessingDependencies = productionDependencies,
): Promise<CurrentCaseReprocessingReport> {
  if (!BATCH_ID_PATTERN.test(options.batchId)) {
    throw new Error("case_reprocessing_batch_id_invalid");
  }
  if (!(await dependencies.adminExists(options.adminUserId))) {
    throw new Error("case_reprocessing_admin_invalid");
  }

  const limit = boundedLimit(options.limit);
  const candidates = await dependencies.listCandidates(
    options.cursor?.trim() ?? "",
    limit,
  );
  const report: CurrentCaseReprocessingReport = {
    mode: options.write ? "write" : "dry-run",
    batchId: options.batchId,
    candidateCount: candidates.length,
    startedCount: 0,
    alreadyScheduledCount: 0,
    ambiguousCount: 0,
    retryableFailureCount: 0,
    issues: [],
    nextCursor:
      candidates.length === limit
        ? (candidates.at(-1)?.patientId ?? null)
        : null,
  };
  if (!options.write) return report;

  for (const candidate of candidates) {
    const sourceId = recoverySourceId(options.batchId, candidate.patientId);
    const existingStatus = await dependencies.existingRunStatus(
      recoveryRunId(sourceId),
    );
    if (existingStatus) {
      report.alreadyScheduledCount += 1;
      continue;
    }
    try {
      const result = await dependencies.startRun(
        candidate,
        {
          adminUserId: options.adminUserId,
          recoverySourceId: sourceId,
        },
        env,
      );
      if (result.success) {
        report.startedCount += 1;
      } else if (result.error === "primary_condition_ambiguous") {
        report.ambiguousCount += 1;
        report.issues.push({
          patientId: candidate.patientId,
          code: result.error,
        });
      } else {
        report.retryableFailureCount += 1;
        report.issues.push({
          patientId: candidate.patientId,
          code: result.error,
        });
      }
    } catch {
      report.retryableFailureCount += 1;
      report.issues.push({
        patientId: candidate.patientId,
        code: "case_reprocessing_start_failed",
      });
    }
  }
  return report;
}

export async function retryFailedCurrentCaseTrialsBatch(
  env: Env,
  options: {
    write?: boolean;
    batchId: string;
    adminUserId: string;
    cursor?: string;
    limit?: number;
    generation?: number;
    assessmentLimit?: number;
  },
): Promise<FailedTrialReprocessingReport> {
  if (!BATCH_ID_PATTERN.test(options.batchId)) {
    throw new Error("case_reprocessing_batch_id_invalid");
  }
  if (!(await productionDependencies.adminExists(options.adminUserId))) {
    throw new Error("case_reprocessing_admin_invalid");
  }
  const limit = boundedLimit(options.limit);
  const generation = Math.max(1, Math.min(options.generation ?? 1, 5));
  const retryPrefix = `case-refresh:trial-retry:${options.batchId}:`;
  const sourceFilter =
    generation === 1
      ? like(
          trialMatchingJobs.id,
          `rework:v3:run-all:case-refresh:${options.batchId}:%`,
        )
      : generation === 2
        ? and(
            like(trialMatchingJobs.id, `${retryPrefix}%`),
            notLike(trialMatchingJobs.id, `${retryPrefix}%:r%`),
          )
        : like(trialMatchingJobs.id, `${retryPrefix}%:r${generation - 1}`);
  const candidates = await db
    .select({
      originalJobId: trialMatchingJobs.id,
      patientId: trialMatchingJobs.patientId,
      snapshotId: trialMatchingJobs.snapshotId,
      contextHash: trialMatchingJobs.contextHash,
      assessmentLimit: trialMatchingJobs.assessmentLimit,
      language: trialMatchingJobs.language,
    })
    .from(trialMatchingJobs)
    .where(
      and(
        sourceFilter,
        eq(trialMatchingJobs.status, "failed"),
        gt(trialMatchingJobs.id, options.cursor?.trim() ?? ""),
      ),
    )
    .orderBy(trialMatchingJobs.id)
    .limit(limit);
  const report: FailedTrialReprocessingReport = {
    mode: options.write ? "write" : "dry-run",
    batchId: options.batchId,
    candidateCount: candidates.length,
    startedCount: 0,
    alreadyScheduledCount: 0,
    retryableFailureCount: 0,
    issues: [],
    nextCursor:
      candidates.length === limit
        ? (candidates.at(-1)?.originalJobId ?? null)
        : null,
  };
  if (!options.write) return report;

  for (const candidate of candidates) {
    const replacementBase = `${retryPrefix}${candidate.patientId}`;
    const replacementId =
      generation === 1 ? replacementBase : `${replacementBase}:r${generation}`;
    const existing = await db.query.trialMatchingJobs.findFirst({
      columns: { status: true },
      where: eq(trialMatchingJobs.id, replacementId),
    });
    if (existing) {
      report.alreadyScheduledCount += 1;
      continue;
    }
    try {
      await triggerTrialMatchingJob(env, {
        patientId: candidate.patientId,
        requestedBy: options.adminUserId,
        userRole: "admin",
        jobId: replacementId,
        paymentMode: "charge",
        assessmentLimit: options.assessmentLimit ?? candidate.assessmentLimit,
        language: candidate.language,
        snapshotId: candidate.snapshotId ?? undefined,
        snapshotHash: candidate.contextHash,
        force: true,
      });
      report.startedCount += 1;
    } catch {
      report.retryableFailureCount += 1;
      report.issues.push({
        patientId: candidate.patientId,
        code: "trial_retry_start_failed",
      });
    }
  }
  return report;
}

export async function retryFailedDocumentsBatch(
  env: Env,
  options: {
    write?: boolean;
    batchId: string;
    adminUserId: string;
    cursor?: string;
    limit?: number;
  },
  dependencies: FailedDocumentReprocessingDependencies = productionDocumentDependencies,
): Promise<FailedDocumentReprocessingReport> {
  if (!BATCH_ID_PATTERN.test(options.batchId)) {
    throw new Error("case_reprocessing_batch_id_invalid");
  }
  if (!(await dependencies.adminExists(options.adminUserId))) {
    throw new Error("case_reprocessing_admin_invalid");
  }
  const limit = boundedLimit(options.limit);
  const candidates = await dependencies.listCandidates(
    options.cursor?.trim() ?? "",
    limit,
  );
  const report: FailedDocumentReprocessingReport = {
    mode: options.write ? "write" : "dry-run",
    batchId: options.batchId,
    candidateCount: candidates.length,
    startedCount: 0,
    alreadyScheduledCount: 0,
    retryableFailureCount: 0,
    issues: [],
    nextCursor:
      candidates.length === limit
        ? (candidates.at(-1)?.documentId ?? null)
        : null,
  };
  if (!options.write) return report;

  for (const candidate of candidates) {
    try {
      await dependencies.retryDocument(candidate, options.adminUserId, env);
      report.startedCount += 1;
    } catch {
      report.retryableFailureCount += 1;
      report.issues.push({
        patientId: candidate.patientId,
        code: "document_retry_start_failed",
      });
    }
  }
  return report;
}
