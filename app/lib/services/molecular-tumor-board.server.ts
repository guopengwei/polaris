import { getR2Binding } from "@workers/shared/bindings";
import { dispatchLlmJob } from "@workers/shared/llm-jobs/dispatch";
import { isLlmJobRuntimeV2MtbEnabled } from "@workers/shared/llm-jobs/flags";
import {
  createLlmJob,
  ensureClaimableLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { and, desc, eq, inArray } from "drizzle-orm";
import {
  type AnalysisReportGroundingSidecar,
  parseAnalysisReportGroundingSidecar,
} from "~/lib/analysis-report/grounding-sidecar";
import {
  type AnalysisReportCompatibility,
  resolveAnalysisReportCompatibility,
} from "~/lib/analysis-report/versioning";
import { MOLECULAR_TUMOR_BOARD_CREDITS } from "~/lib/constants/credits";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  aiTaskOutputs,
  aiTasks,
  documentInsights,
  documents,
  molecularTumorBoardReports,
} from "~/lib/database/schema";
import { readInsightTextArtifacts } from "~/lib/documents/insight-artifacts";
import type { LanguageCode } from "~/lib/i18n/types";
import { mapWithConcurrencyLimit } from "~/lib/services/bounded-concurrency";
import {
  buildMolecularTumorBoardGenerationIdentity,
  isTerminalMolecularTumorBoardJobStatus,
  resolveMolecularTumorBoardReportVersions,
} from "~/lib/services/molecular-tumor-board-generation";
import { assertMolecularTumorBoardReleaseApproved } from "~/lib/services/molecular-tumor-board-release";
import { cleanMolecularTumorBoardReportMarkdown } from "~/lib/services/molecular-tumor-board-report-cleanup";
import {
  classifyMolecularTumorBoardSource,
  type MolecularTumorBoardSourceRole,
  type MolecularTumorBoardSourceRoleMatch,
} from "~/lib/services/molecular-tumor-board-source-classifier";
import {
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
} from "~/lib/services/payment-gate.server";

export const MOLECULAR_TUMOR_BOARD_TASK_TYPE = "molecular_tumor_board" as const;
const MOLECULAR_TUMOR_BOARD_SERVICE_TYPE = "molecular_tumor_board" as const;

export const DEFAULT_MOLECULAR_TUMOR_BOARD_MODEL = "gemini-3.8-flash" as const;

type AiTaskStatus = "queued" | "processing" | "completed" | "failed";
type MolecularTumorBoardPaymentMode = "charge" | "reserved";

function isMtbRuntimeV2Enabled(env: Env): boolean {
  return isLlmJobRuntimeV2MtbEnabled(
    env as { readonly LLM_JOB_RUNTIME_V2_MTB?: string | boolean },
  );
}

export type TumorBoardSourceDocument = {
  documentId: string;
  title: string | null;
  documentType: string | null;
  uploadedAt: string | null;
  updatedAt: string | null;
  extractedText: string;
};

export type TumorBoardSources = {
  pathologyReport: TumorBoardSourceDocument | null;
  genomicsReport: TumorBoardSourceDocument | null;
};

export type MolecularTumorBoardTaskSummary =
  Partial<AnalysisReportGroundingSidecar> & {
    taskId: string;
    status: AiTaskStatus;
    pdfKey: string | null;
    interactionId: string | null;
    pathologyDocumentId: string | null;
    genomicsDocumentId: string | null;
    lastError: string | null;
    queuedAt: string;
    startedAt: string | null;
    completedAt: string | null;
    updatedAt: string;
    reportMarkdown: string | null;
    promptVersion?: number;
    schemaVersion?: number;
    compatibility?: AnalysisReportCompatibility;
    upgradeEligible?: boolean;
    reportManifest?: Record<string, unknown> | null;
  };

type MolecularTumorBoardPayload = {
  interactionId?: string;
  reportId?: string;
  agent: string;
  promptVersion: number;
  schemaVersion: number;
  language: LanguageCode;
  sourceDocuments: {
    pathologyDocumentId: string;
    genomicsDocumentId: string;
  };
  inputMetrics?: {
    pathologyChars: number;
    genomicsChars: number;
    totalChars: number;
  };
};

function safeParseJson<T>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function toIsoString(
  value: number | Date | string | null | undefined,
): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? value : new Date(parsed).toISOString();
  }
  return null;
}

function hasInsightTextReference(insight: {
  extractedText: string | null;
  markdown: string | null;
  extractedTextStorageKey: string | null;
  markdownStorageKey: string | null;
}): boolean {
  return Boolean(
    insight.markdown?.trim() ||
      insight.extractedText?.trim() ||
      insight.markdownStorageKey ||
      insight.extractedTextStorageKey,
  );
}

async function loadLatestDocumentInsights(
  documentIds: readonly string[],
): Promise<
  Map<
    string,
    {
      extractedText: string | null;
      markdown: string | null;
      extractedTextStorageKey: string | null;
      markdownStorageKey: string | null;
      updatedAt: number | Date | string | null;
    }
  >
> {
  if (documentIds.length === 0) return new Map();
  const rows = await db
    .select({
      documentId: documentInsights.documentId,
      extractedText: documentInsights.extractedText,
      markdown: documentInsights.markdown,
      extractedTextStorageKey: documentInsights.extractedTextStorageKey,
      markdownStorageKey: documentInsights.markdownStorageKey,
      updatedAt: documentInsights.updatedAt,
    })
    .from(documentInsights)
    .where(inArray(documentInsights.documentId, [...documentIds]))
    .orderBy(desc(documentInsights.updatedAt));

  const latest = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    if (!latest.has(row.documentId) && hasInsightTextReference(row)) {
      latest.set(row.documentId, row);
    }
  }

  return new Map(
    [...latest.entries()].map(([documentId, row]) => [
      documentId,
      {
        extractedText: row.extractedText,
        markdown: row.markdown,
        extractedTextStorageKey: row.extractedTextStorageKey,
        markdownStorageKey: row.markdownStorageKey,
        updatedAt: row.updatedAt,
      },
    ]),
  );
}

type ClassifiedSourceDocument = Awaited<
  ReturnType<typeof resolveTumorBoardSourceDocuments>
>[number];

function sourceMatchRank(match: MolecularTumorBoardSourceRoleMatch): number {
  if (match === "metadata") return 2;
  if (match === "content") return 1;
  return 0;
}

function sourceTimestamp(value: Date | number | string | null): number {
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  return 0;
}

function rankSourceCandidates(
  documentsToRank: ClassifiedSourceDocument[],
  role: MolecularTumorBoardSourceRole,
): ClassifiedSourceDocument[] {
  return documentsToRank
    .filter((document) => document.classification[role] !== null)
    .sort((left, right) => {
      const tierDifference =
        sourceMatchRank(right.classification[role]) -
        sourceMatchRank(left.classification[role]);
      if (tierDifference !== 0) return tierDifference;

      const uploadedDifference =
        sourceTimestamp(right.uploadedAt) - sourceTimestamp(left.uploadedAt);
      if (uploadedDifference !== 0) return uploadedDifference;

      const createdDifference =
        sourceTimestamp(right.createdAt) - sourceTimestamp(left.createdAt);
      if (createdDifference !== 0) return createdDifference;
      return left.id.localeCompare(right.id);
    });
}

function selectSourcePair(documentsToSelect: ClassifiedSourceDocument[]): {
  pathology: ClassifiedSourceDocument | undefined;
  genomics: ClassifiedSourceDocument | undefined;
} {
  const pathologyCandidates = rankSourceCandidates(
    documentsToSelect,
    "pathology",
  );
  const genomicsCandidates = rankSourceCandidates(
    documentsToSelect,
    "genomics",
  );
  let bestDistinct:
    | {
        pathology: ClassifiedSourceDocument;
        genomics: ClassifiedSourceDocument;
        metadataMatches: number;
        rankSum: number;
        pathologyRank: number;
      }
    | undefined;

  for (const [pathologyRank, pathology] of pathologyCandidates.entries()) {
    for (const [genomicsRank, genomics] of genomicsCandidates.entries()) {
      if (pathology.id === genomics.id) continue;
      const metadataMatches =
        Number(pathology.classification.pathology === "metadata") +
        Number(genomics.classification.genomics === "metadata");
      const candidate = {
        pathology,
        genomics,
        metadataMatches,
        rankSum: pathologyRank + genomicsRank,
        pathologyRank,
      };
      if (
        !bestDistinct ||
        candidate.metadataMatches > bestDistinct.metadataMatches ||
        (candidate.metadataMatches === bestDistinct.metadataMatches &&
          candidate.rankSum < bestDistinct.rankSum) ||
        (candidate.metadataMatches === bestDistinct.metadataMatches &&
          candidate.rankSum === bestDistinct.rankSum &&
          candidate.pathologyRank < bestDistinct.pathologyRank)
      ) {
        bestDistinct = candidate;
      }
    }
  }

  if (bestDistinct) return bestDistinct;
  return {
    pathology: pathologyCandidates[0],
    genomics: genomicsCandidates[0],
  };
}

async function resolveTumorBoardSourceDocuments(
  candidateDocs: Awaited<ReturnType<typeof db.query.documents.findMany>>,
  insights: Awaited<ReturnType<typeof loadLatestDocumentInsights>>,
) {
  const r2 = getR2Binding();
  return mapWithConcurrencyLimit(candidateDocs, 3, async (doc) => {
    const insight = insights.get(doc.id);
    const text = insight
      ? await readInsightTextArtifacts({ r2, insight }).catch(() => null)
      : null;
    const extractedText = text?.markdown ?? text?.extractedText ?? null;
    return {
      ...doc,
      extractedText,
      insightUpdatedAt: insight?.updatedAt ?? null,
      classification: classifyMolecularTumorBoardSource({
        title: doc.title,
        documentType: doc.documentType,
        extractedText,
      }),
    };
  });
}

export async function getTumorBoardSources(
  patientId: string,
): Promise<TumorBoardSources> {
  const candidateDocs = await db.query.documents.findMany({
    where: and(
      eq(documents.patientId, patientId),
      eq(documents.status, "ready"),
    ),
    orderBy: (document, { desc: orderDesc }) => [
      orderDesc(document.uploadedAt),
      orderDesc(document.createdAt),
    ],
    limit: 80,
  });
  if (candidateDocs.length === 0) {
    return { pathologyReport: null, genomicsReport: null };
  }

  const candidateIds = candidateDocs.map((doc) => doc.id);
  const insights = await loadLatestDocumentInsights(candidateIds);

  const resolvedDocs = (
    await resolveTumorBoardSourceDocuments(candidateDocs, insights)
  ).filter((doc) => Boolean(doc.extractedText?.trim()));
  const { pathology, genomics } = selectSourcePair(resolvedDocs);

  return {
    pathologyReport: pathology
      ? {
          documentId: pathology.id,
          title: pathology.title,
          documentType: pathology.documentType,
          uploadedAt: toIsoString(pathology.uploadedAt),
          updatedAt:
            toIsoString(pathology.insightUpdatedAt) ??
            toIsoString(pathology.updatedAt),
          extractedText: pathology.extractedText ?? "",
        }
      : null,
    genomicsReport: genomics
      ? {
          documentId: genomics.id,
          title: genomics.title,
          documentType: genomics.documentType,
          uploadedAt: toIsoString(genomics.uploadedAt),
          updatedAt:
            toIsoString(genomics.insightUpdatedAt) ??
            toIsoString(genomics.updatedAt),
          extractedText: genomics.extractedText ?? "",
        }
      : null,
  };
}

async function resolveTumorBoardSourceDocumentById(
  patientId: string,
  documentId: string,
): Promise<TumorBoardSourceDocument | null> {
  const [doc] = await db.query.documents.findMany({
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
      eq(documents.status, "ready"),
    ),
    limit: 1,
  });
  if (!doc) return null;

  const insights = await loadLatestDocumentInsights([doc.id]);
  const insight = insights.get(doc.id);
  if (!insight) return null;

  const r2 = getR2Binding();
  const text = await readInsightTextArtifacts({ r2, insight });
  const extractedText = (text.markdown ?? text.extractedText ?? "").trim();
  if (!extractedText) return null;

  return {
    documentId: doc.id,
    title: doc.title,
    documentType: doc.documentType,
    uploadedAt: toIsoString(doc.uploadedAt),
    updatedAt: toIsoString(insight.updatedAt) ?? toIsoString(doc.updatedAt),
    extractedText,
  };
}

/**
 * Resolves the two source documents directly by id, skipping the
 * full candidate scan and classification pass in getTumorBoardSources.
 * Callers must have already established (e.g. via a prior
 * getTumorBoardSources call) that these ids are the correct pathology
 * and genomics documents for this patient.
 */
export async function getTumorBoardSourcesByIds(
  patientId: string,
  ids: { pathologyDocumentId: string; genomicsDocumentId: string },
): Promise<TumorBoardSources> {
  const [pathologyReport, genomicsReport] = await Promise.all([
    resolveTumorBoardSourceDocumentById(patientId, ids.pathologyDocumentId),
    resolveTumorBoardSourceDocumentById(patientId, ids.genomicsDocumentId),
  ]);

  return { pathologyReport, genomicsReport };
}

/**
 * Resolves the sources needed to start a task from a "start" form
 * submission. When the client already resolved source document ids
 * (from a prior getTumorBoardSources call in the loader), this avoids
 * re-scanning and re-classifying every ready document. Falls back to
 * the full scan when ids are missing or no longer resolve, so stale
 * or tampered form data can't break starting a report.
 */
export async function resolveTumorBoardStartSources(
  patientId: string,
  formData: FormData,
): Promise<TumorBoardSources> {
  const pathologyDocumentId = formData.get("pathologyDocumentId");
  const genomicsDocumentId = formData.get("genomicsDocumentId");

  if (
    typeof pathologyDocumentId === "string" &&
    pathologyDocumentId.trim().length > 0 &&
    typeof genomicsDocumentId === "string" &&
    genomicsDocumentId.trim().length > 0
  ) {
    const sources = await getTumorBoardSourcesByIds(patientId, {
      pathologyDocumentId: pathologyDocumentId.trim(),
      genomicsDocumentId: genomicsDocumentId.trim(),
    });
    if (sources.pathologyReport && sources.genomicsReport) {
      return sources;
    }
  }

  return getTumorBoardSources(patientId);
}

export async function listMolecularTumorBoardTasks(
  patientId: string,
  { limit = 20 }: { limit?: number } = {},
): Promise<MolecularTumorBoardTaskSummary[]> {
  const taskRows = await db
    .select()
    .from(aiTasks)
    .where(
      and(
        eq(aiTasks.patientId, patientId),
        eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
      ),
    )
    .orderBy(desc(aiTasks.queuedAt))
    .limit(limit);

  if (taskRows.length === 0) return [];

  const taskIds = taskRows.map((task) => task.id);

  // Also load from reports table to get complete results
  const reportRows = await db
    .select()
    .from(molecularTumorBoardReports)
    .where(inArray(molecularTumorBoardReports.id, taskIds));

  const reportByTaskId = new Map<string, (typeof reportRows)[number]>();
  for (const row of reportRows) {
    reportByTaskId.set(row.id, row);
  }

  const outputRows = await db
    .select()
    .from(aiTaskOutputs)
    .where(inArray(aiTaskOutputs.taskId, taskIds))
    .orderBy(desc(aiTaskOutputs.updatedAt));

  const outputByTask = new Map<string, (typeof outputRows)[number]>();
  for (const row of outputRows) {
    if (!outputByTask.has(row.taskId)) {
      outputByTask.set(row.taskId, row);
    }
  }

  return taskRows.map((task) => {
    const payload = safeParseJson<MolecularTumorBoardPayload>(task.payload);
    const output = outputByTask.get(task.id);
    const report = reportByTaskId.get(task.id);
    const reportMetadata = safeParseJson<Record<string, unknown>>(
      report?.metadata,
    );

    const outputResult = safeParseJson<{ reportMarkdown?: unknown }>(
      output?.result,
    );

    const rawReportMarkdown =
      typeof outputResult?.reportMarkdown === "string"
        ? outputResult.reportMarkdown
        : (report?.reportMarkdown ?? null);

    return {
      taskId: task.id,
      status: task.status,
      pdfKey: report?.pdfKey ?? null,
      interactionId: payload?.interactionId ?? null,
      pathologyDocumentId:
        payload?.sourceDocuments.pathologyDocumentId ??
        report?.pathologyDocumentId ??
        null,
      genomicsDocumentId:
        payload?.sourceDocuments.genomicsDocumentId ??
        report?.genomicsDocumentId ??
        null,
      lastError: task.lastError ?? report?.lastError ?? null,
      queuedAt: toIsoString(task.queuedAt) ?? new Date().toISOString(),
      startedAt: toIsoString(task.startedAt) ?? toIsoString(report?.startedAt),
      completedAt:
        toIsoString(task.completedAt) ?? toIsoString(report?.completedAt),
      updatedAt: toIsoString(task.updatedAt) ?? new Date().toISOString(),
      reportMarkdown: rawReportMarkdown
        ? cleanMolecularTumorBoardReportMarkdown(rawReportMarkdown)
        : null,
      ...resolveAnalysisReportCompatibility("molecular_tumor_board", {
        promptVersion: report?.promptVersion ?? payload?.promptVersion,
        schemaVersion: report?.schemaVersion ?? payload?.schemaVersion,
      }),
      reportManifest: safeParseJson<Record<string, unknown>>(
        report?.reportManifest,
      ),
      ...parseAnalysisReportGroundingSidecar(reportMetadata),
    };
  });
}

export async function deriveTumorBoardInputHash(input: {
  pathologyText: string;
  genomicsText: string;
  agent: string;
  language: string;
  promptVersion: number;
  schemaVersion: number;
}): Promise<string> {
  const combined = JSON.stringify({
    pathology: input.pathologyText,
    genomics: input.genomicsText,
    agent: input.agent,
    language: input.language,
    version: input.promptVersion,
    schemaVersion: input.schemaVersion,
  });
  return sha256Hex(combined);
}

function normalizeSuppliedMolecularTumorBoardTaskId(
  taskId: string | undefined,
): string | undefined {
  const normalized = taskId?.trim();
  return normalized ? normalized : undefined;
}

async function enqueueMolecularTumorBoardTaskMessage(
  env: Env,
  input: {
    taskId: string;
    patientId: string;
    language: LanguageCode;
    runtimeV2Enabled: boolean;
  },
): Promise<void> {
  if (input.runtimeV2Enabled) {
    const [task] = await db
      .select({
        id: aiTasks.id,
        idempotencyKey: aiTasks.idempotencyKey,
        payload: aiTasks.payload,
      })
      .from(aiTasks)
      .where(eq(aiTasks.id, input.taskId))
      .limit(1);
    if (!task) {
      throw new Error(`Molecular tumor board task ${input.taskId} not found`);
    }
    const taskPayload = safeParseJson<MolecularTumorBoardPayload>(task.payload);

    const ensured = await ensureClaimableLlmJob(db, {
      id: input.taskId,
      worker: "molecular-tumor-board",
      jobType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
      patientId: input.patientId,
      requestedBy: input.patientId,
      phase: "default",
      priority: "interactive",
      maxAttempts: 3,
      promptVersion: taskPayload?.promptVersion ?? 1,
      schemaVersion: taskPayload?.schemaVersion ?? 1,
      idempotencyKey: task.idempotencyKey,
      payload: safeParseJson(task.payload),
      availableAt: new Date(),
      queuedAt: new Date(),
      legacyTable: "ai_tasks",
      legacyJobId: input.taskId,
    });
    if (!ensured.shouldEnqueue) {
      return;
    }

    await dispatchLlmJob(db, env.MOLECULAR_TUMOR_BOARD_QUEUE, {
      jobId: input.taskId,
      worker: "molecular-tumor-board",
    });
    return;
  }

  await env.MOLECULAR_TUMOR_BOARD_QUEUE.send({
    taskId: input.taskId,
    patientId: input.patientId,
    language: input.language,
    action: "start",
  });
}

export async function startMolecularTumorBoardTask(
  env: Env,
  input: {
    patientId: string;
    billingUserId?: string;
    userRole: string;
    sources: TumorBoardSources;
    language: LanguageCode;
    agent?: string;
    force?: boolean;
    taskId?: string;
    paymentMode?: MolecularTumorBoardPaymentMode;
  },
): Promise<{ taskId: string; status: AiTaskStatus; cached?: boolean }> {
  assertMolecularTumorBoardReleaseApproved(env);

  if (!env.MOLECULAR_TUMOR_BOARD_QUEUE) {
    throw new Error(
      "Service configuration error: MOLECULAR_TUMOR_BOARD_QUEUE is not bound",
    );
  }

  const pathology = input.sources.pathologyReport;
  const genomics = input.sources.genomicsReport;
  if (!pathology || !genomics) {
    throw new Error(
      "Molecular Tumor Board requires both a pathology report and a genomic/mutation report.",
    );
  }

  const agent = input.agent ?? DEFAULT_MOLECULAR_TUMOR_BOARD_MODEL;
  const versions = resolveMolecularTumorBoardReportVersions(env);
  const { promptVersion, schemaVersion } = versions;
  const runtimeV2Enabled = isMtbRuntimeV2Enabled(env);
  const suppliedTaskId = normalizeSuppliedMolecularTumorBoardTaskId(
    input.taskId,
  );
  const paymentMode = input.paymentMode ?? "charge";
  const inputHash = await deriveTumorBoardInputHash({
    pathologyText: pathology.extractedText,
    genomicsText: genomics.extractedText,
    agent,
    language: input.language,
    promptVersion,
    schemaVersion,
  });

  if (suppliedTaskId) {
    const [existingSuppliedTask] = await db
      .select({
        id: aiTasks.id,
        status: aiTasks.status,
      })
      .from(aiTasks)
      .where(
        and(
          eq(aiTasks.id, suppliedTaskId),
          eq(aiTasks.patientId, input.patientId),
          eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
        ),
      )
      .limit(1);

    if (existingSuppliedTask) {
      if (
        existingSuppliedTask.status === "queued" ||
        existingSuppliedTask.status === "processing"
      ) {
        await enqueueMolecularTumorBoardTaskMessage(env, {
          taskId: existingSuppliedTask.id,
          patientId: input.patientId,
          language: input.language,
          runtimeV2Enabled,
        });
      }
      return {
        taskId: existingSuppliedTask.id,
        status: existingSuppliedTask.status,
      };
    }
  }

  // Check for cached completed report
  if (!input.force) {
    const [existing] = await db
      .select()
      .from(molecularTumorBoardReports)
      .where(
        and(
          eq(molecularTumorBoardReports.patientId, input.patientId),
          eq(molecularTumorBoardReports.inputHash, inputHash),
          eq(molecularTumorBoardReports.status, "completed"),
        ),
      )
      .limit(1);

    if (existing) {
      const now = new Date();
      const cachedPayload: MolecularTumorBoardPayload = {
        agent: existing.agent,
        promptVersion: existing.promptVersion ?? promptVersion,
        schemaVersion: existing.schemaVersion ?? schemaVersion,
        language: existing.language as LanguageCode,
        sourceDocuments: {
          pathologyDocumentId: existing.pathologyDocumentId,
          genomicsDocumentId: existing.genomicsDocumentId,
        },
      };

      await db
        .insert(aiTasks)
        .values({
          id: existing.id,
          patientId: input.patientId,
          taskType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
          status: "completed",
          priority: "interactive",
          attempts: 0,
          lastError: existing.lastError ?? null,
          idempotencyKey: existing.inputHash,
          payload: JSON.stringify(cachedPayload),
          traceId: null,
          queuedAt: now,
          startedAt: existing.startedAt ?? existing.createdAt ?? now,
          completedAt: existing.completedAt ?? existing.updatedAt ?? now,
          updatedAt: now,
        })
        .onConflictDoNothing();

      await db
        .update(aiTasks)
        .set({
          status: "completed",
          lastError: existing.lastError ?? null,
          idempotencyKey: existing.inputHash,
          payload: JSON.stringify(cachedPayload),
          queuedAt: now,
          startedAt: existing.startedAt ?? existing.createdAt ?? now,
          completedAt: existing.completedAt ?? existing.updatedAt ?? now,
          updatedAt: now,
        })
        .where(eq(aiTasks.id, existing.id));

      return { taskId: existing.id, status: "completed", cached: true };
    }
  }

  // Reuse active work. A failed legacy task can be reset only while its
  // canonical job remains claimable; terminal canonical history gets a new
  // replacement generation identity below.
  const [existingTask] = await db
    .select({
      id: aiTasks.id,
      status: aiTasks.status,
    })
    .from(aiTasks)
    .where(
      and(
        eq(aiTasks.patientId, input.patientId),
        eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
        eq(aiTasks.idempotencyKey, inputHash),
      ),
    )
    .limit(1);

  let replacesFailedTaskId: string | null = null;
  if (existingTask) {
    // Retry a failed task in place only while the canonical job is claimable.
    if (existingTask.status === "failed") {
      const now = new Date();
      const payload: MolecularTumorBoardPayload = {
        agent,
        promptVersion,
        schemaVersion,
        language: input.language,
        sourceDocuments: {
          pathologyDocumentId: pathology.documentId,
          genomicsDocumentId: genomics.documentId,
        },
      };

      const ensuredCanonicalJob = runtimeV2Enabled
        ? await ensureClaimableLlmJob(db, {
            id: existingTask.id,
            worker: "molecular-tumor-board",
            jobType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
            patientId: input.patientId,
            requestedBy: input.patientId,
            phase: "default",
            priority: "interactive",
            maxAttempts: 3,
            ...versions,
            idempotencyKey: inputHash,
            payload,
            availableAt: now,
            queuedAt: now,
            legacyTable: "ai_tasks",
            legacyJobId: existingTask.id,
          })
        : null;

      if (ensuredCanonicalJob && !ensuredCanonicalJob.shouldEnqueue) {
        if (
          isTerminalMolecularTumorBoardJobStatus(ensuredCanonicalJob.job.status)
        ) {
          replacesFailedTaskId = existingTask.id;
        } else {
          return { taskId: existingTask.id, status: existingTask.status };
        }
      }

      if (!replacesFailedTaskId) {
        const retryStatements = [
          db
            .update(aiTasks)
            .set({
              status: "queued",
              lastError: null,
              attempts: 0,
              queuedAt: now,
              completedAt: null,
              updatedAt: now,
            })
            .where(eq(aiTasks.id, existingTask.id)),

          db
            .update(molecularTumorBoardReports)
            .set({
              status: "queued",
              lastError: null,
              completedAt: null,
              updatedAt: now,
            })
            .where(eq(molecularTumorBoardReports.id, existingTask.id)),
        ];
        for (const statement of retryStatements) await statement;

        if (runtimeV2Enabled) {
          if (!ensuredCanonicalJob) {
            throw new Error(
              `Missing canonical molecular tumor board retry state for task ${existingTask.id}`,
            );
          }
          await dispatchLlmJob(db, env.MOLECULAR_TUMOR_BOARD_QUEUE, {
            jobId: existingTask.id,
            worker: "molecular-tumor-board",
          });
        } else {
          await env.MOLECULAR_TUMOR_BOARD_QUEUE.send({
            taskId: existingTask.id,
            patientId: input.patientId,
            language: input.language,
            action: "start",
          });
        }

        return { taskId: existingTask.id, status: "queued" };
      }
    }

    // For queued, processing, or completed, return the existing status
    if (!replacesFailedTaskId) {
      return { taskId: existingTask.id, status: existingTask.status };
    }
  }

  const now = new Date();
  const taskId = suppliedTaskId ?? crypto.randomUUID();
  const { idempotencyKey, generationKey } =
    buildMolecularTumorBoardGenerationIdentity({
      ...versions,
      inputHash,
      language: input.language,
      audience: input.userRole === "patient" ? "patient" : "support",
      taskId,
      replacesFailedTask: Boolean(replacesFailedTaskId),
    });
  let paymentRecordId: string | null = null;

  try {
    if (paymentMode === "charge") {
      const paymentResult = await processJobPayment(
        input.billingUserId ?? input.patientId,
        input.userRole,
        taskId,
        MOLECULAR_TUMOR_BOARD_SERVICE_TYPE,
        MOLECULAR_TUMOR_BOARD_CREDITS,
      );

      if (!paymentResult.canProceed) {
        throw new PaymentRequiredError(
          paymentResult.reason,
          paymentResult.creditBalance,
          paymentResult.freeTrialRemaining,
        );
      }
      paymentRecordId = paymentResult.paymentRecordId;
    }

    const payload: MolecularTumorBoardPayload = {
      agent,
      promptVersion,
      schemaVersion,
      language: input.language,
      sourceDocuments: {
        pathologyDocumentId: pathology.documentId,
        genomicsDocumentId: genomics.documentId,
      },
    };

    const creationStatements = [
      db.insert(aiTasks).values({
        id: taskId,
        patientId: input.patientId,
        taskType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
        status: "queued",
        priority: "interactive",
        attempts: 0,
        lastError: null,
        idempotencyKey,
        payload: JSON.stringify(payload),
        traceId: null,
        queuedAt: now,
        updatedAt: now,
      }),
      db.insert(molecularTumorBoardReports).values({
        id: taskId,
        patientId: input.patientId,
        pathologyDocumentId: pathology.documentId,
        genomicsDocumentId: genomics.documentId,
        inputHash,
        status: "queued",
        agent,
        language: input.language,
        promptVersion,
        schemaVersion,
        generationKey,
        createdAt: now,
        updatedAt: now,
      }),
    ];
    for (const statement of creationStatements) await statement;

    if (runtimeV2Enabled) {
      await createLlmJob(db, {
        id: taskId,
        worker: "molecular-tumor-board",
        jobType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
        patientId: input.patientId,
        requestedBy: input.patientId,
        phase: "default",
        priority: "interactive",
        maxAttempts: 3,
        ...versions,
        idempotencyKey,
        payload,
        availableAt: now,
        queuedAt: now,
        legacyTable: "ai_tasks",
        legacyJobId: taskId,
      });
    }

    await enqueueMolecularTumorBoardTaskMessage(env, {
      taskId,
      patientId: input.patientId,
      language: input.language,
      runtimeV2Enabled,
    });

    return { taskId, status: "queued" };
  } catch (error) {
    if (paymentMode === "charge" && paymentRecordId) {
      await refundPaymentRecord(paymentRecordId, "molecular_tumor_board_error");
    }
    throw error;
  }
}

export async function refreshMolecularTumorBoardTask(
  env: Env,
  input: { patientId: string; taskId: string },
): Promise<{
  status: AiTaskStatus;
  reportMarkdown: string | null;
  lastError: string | null;
}> {
  if (!env.MOLECULAR_TUMOR_BOARD_QUEUE) {
    throw new Error(
      "Service configuration error: MOLECULAR_TUMOR_BOARD_QUEUE is not bound",
    );
  }

  const [task] = await db
    .select()
    .from(aiTasks)
    .where(
      and(
        eq(aiTasks.id, input.taskId),
        eq(aiTasks.patientId, input.patientId),
        eq(aiTasks.taskType, MOLECULAR_TUMOR_BOARD_TASK_TYPE),
      ),
    )
    .limit(1);

  if (!task) {
    throw new Error("Tumor board analysis task not found");
  }

  // If status is not final, ensure worker checks it
  if (task.status !== "completed" && task.status !== "failed") {
    await env.MOLECULAR_TUMOR_BOARD_QUEUE.send({
      taskId: input.taskId,
      patientId: input.patientId,
      action: "poll",
    });
  }

  // Retrieve latest output if completed
  let reportMarkdown: string | null = null;
  if (task.status === "completed") {
    const [report] = await db
      .select({ reportMarkdown: molecularTumorBoardReports.reportMarkdown })
      .from(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.id, task.id))
      .limit(1);

    if (report?.reportMarkdown) {
      reportMarkdown = report.reportMarkdown;
    } else {
      const [output] = await db
        .select({ result: aiTaskOutputs.result })
        .from(aiTaskOutputs)
        .where(eq(aiTaskOutputs.taskId, task.id))
        .limit(1);

      const result = safeParseJson<{ reportMarkdown: string }>(output?.result);
      reportMarkdown = result?.reportMarkdown ?? null;
    }
  }

  if (reportMarkdown) {
    reportMarkdown = cleanMolecularTumorBoardReportMarkdown(reportMarkdown);
  }

  return { status: task.status, reportMarkdown, lastError: task.lastError };
}
