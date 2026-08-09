import { getR2Binding } from "@workers/shared/bindings";
import { isLlmJobRuntimeV2MtbEnabled } from "@workers/shared/llm-jobs/flags";
import {
  createLlmJob,
  ensureClaimableLlmJob,
} from "@workers/shared/llm-jobs/runtime";
import { createLlmJobQueueMessage } from "@workers/shared/queues";
import { and, desc, eq, inArray } from "drizzle-orm";

import { MOLECULAR_TUMOR_BOARD_CREDITS } from "~/lib/constants/credits";
import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  aiTaskOutputs,
  aiTasks,
  documentInsights,
  documentProcessingJobs,
  documents,
  molecularTumorBoardReports,
  user,
} from "~/lib/database/schema";
import { isClinicianVerifiedSourceFact } from "~/lib/documents/clinical-insight-trust";
import { readInsightTextArtifacts } from "~/lib/documents/insight-artifacts";
import type { LanguageCode } from "~/lib/i18n/types";
import { assertMolecularTumorBoardReleaseApproved } from "~/lib/services/molecular-tumor-board-release";
import { cleanMolecularTumorBoardReportMarkdown } from "~/lib/services/molecular-tumor-board-report-cleanup";
import {
  PaymentRequiredError,
  processJobPayment,
  refundPaymentRecord,
} from "~/lib/services/payment-gate.server";

export const MOLECULAR_TUMOR_BOARD_TASK_TYPE = "molecular_tumor_board" as const;
const MOLECULAR_TUMOR_BOARD_SERVICE_TYPE = "molecular_tumor_board" as const;

export const DEFAULT_MOLECULAR_TUMOR_BOARD_MODEL = "gemini-3.6-flash" as const;

const PROMPT_VERSION = 5 as const;
const LEGACY_PROMPT_VERSION = 4 as const;
const MTB_PROMPT_V5_FLAG = "MTB_PROMPT_V5" as const;

type AiTaskStatus = "queued" | "processing" | "completed" | "failed";
type MolecularTumorBoardPaymentMode = "charge" | "reserved";

function isFeatureFlagEnabled(
  value: string | undefined,
  defaultValue = true,
): boolean {
  if (!value) return defaultValue;

  const normalized = value.trim().toLowerCase();
  if (["0", "false", "off", "no", "disabled"].includes(normalized)) {
    return false;
  }
  if (["1", "true", "on", "yes", "enabled"].includes(normalized)) {
    return true;
  }

  return defaultValue;
}

function readFeatureFlag(env: Env, name: string): string | undefined {
  const value = (env as unknown as Record<string, unknown>)[name];
  return typeof value === "string" ? value : undefined;
}

function resolvePromptVersion(env: Env): 4 | 5 {
  return isFeatureFlagEnabled(readFeatureFlag(env, MTB_PROMPT_V5_FLAG), true)
    ? PROMPT_VERSION
    : LEGACY_PROMPT_VERSION;
}

function isMtbRuntimeV2Enabled(env: Env): boolean {
  return isLlmJobRuntimeV2MtbEnabled(
    env as { readonly LLM_JOB_RUNTIME_V2_MTB?: string | boolean },
  );
}

export type TumorBoardSourceDocument = {
  documentId: string;
  documentInsightId?: string;
  sourceJobId?: string;
  documentVersion?: number;
  documentChecksum?: string;
  contentChecksum?: string;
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

export type TumorBoardSourceSummary = Pick<
  TumorBoardSourceDocument,
  "documentId" | "title" | "documentType" | "uploadedAt" | "updatedAt"
>;

export type TumorBoardSourceSummaries = {
  pathologyReport: TumorBoardSourceSummary | null;
  genomicsReport: TumorBoardSourceSummary | null;
};

export type MolecularTumorBoardTaskSummary = {
  taskId: string;
  status: AiTaskStatus;
  pdfKey: string | null;
  agent: string | null;
  interactionId: string | null;
  pathologyDocumentId: string | null;
  genomicsDocumentId: string | null;
  lastError: string | null;
  queuedAt: string;
  startedAt: string | null;
  completedAt: string | null;
  updatedAt: string;
  reportMarkdown: string | null;
};

type MolecularTumorBoardSourceReference = {
  documentId: string;
  insightId: string;
  sourceJobId: string;
  documentVersion: number;
  documentChecksum: string;
  contentChecksum: string;
};

type MolecularTumorBoardPayload = {
  interactionId?: string;
  reportId?: string;
  agent: string;
  promptVersion: number;
  language: LanguageCode;
  sourceDocuments: {
    pathologyDocumentId: string;
    genomicsDocumentId: string;
    pathologySource?: MolecularTumorBoardSourceReference;
    genomicsSource?: MolecularTumorBoardSourceReference;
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

const PATHOLOGY_HINTS = [
  "pathology",
  "histopathology",
  "surgical pathology",
  "cytology",
  "biopsy",
  "resection",
] as const;

const GENOMICS_HINTS = [
  "genetic",
  "genetics",
  "genomic",
  "genomics",
  "mutation",
  "mutations",
  "molecular",
  "sequencing",
  "ngs",
  "next generation",
  "foundation",
  "guardant",
  "tempus",
  "caris",
  "signatera",
] as const;

function normalizeText(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

function matchesAnyHint(value: string, hints: readonly string[]): boolean {
  if (!value) return false;
  return hints.some((hint) => value.includes(hint));
}

function isPathologyCandidate(document: {
  title: string | null;
  documentType: string | null;
}) {
  const combined = `${document.title ?? ""} ${document.documentType ?? ""}`;
  return matchesAnyHint(normalizeText(combined), PATHOLOGY_HINTS);
}

function isGenomicsCandidate(document: {
  title: string | null;
  documentType: string | null;
}) {
  const combined = `${document.title ?? ""} ${document.documentType ?? ""}`;
  return matchesAnyHint(normalizeText(combined), GENOMICS_HINTS);
}

async function loadLatestDocumentInsights(
  documentIds: readonly string[],
): Promise<
  Map<
    string,
    {
      documentInsightId: string;
      sourceJobId: string;
      extractedText: string | null;
      markdown: string | null;
      extractedTextStorageKey: string | null;
      markdownStorageKey: string | null;
      updatedAt: number | Date | string | null;
    }
  >
> {
  if (documentIds.length === 0) return new Map();

  // Determine recency before filtering by status or insight availability. This
  // prevents an older verified extraction from being used while a newer job is
  // queued, processing, failed, or awaiting clinical review.
  const jobRows = await db
    .select({
      documentId: documentProcessingJobs.documentId,
      jobId: documentProcessingJobs.id,
      status: documentProcessingJobs.status,
      queuedAt: documentProcessingJobs.queuedAt,
      updatedAt: documentProcessingJobs.updatedAt,
    })
    .from(documentProcessingJobs)
    .where(inArray(documentProcessingJobs.documentId, [...documentIds]))
    .orderBy(
      desc(documentProcessingJobs.queuedAt),
      desc(documentProcessingJobs.updatedAt),
      desc(documentProcessingJobs.id),
    );

  const latestJobByDocument = new Map<
    string,
    { jobId: string; status: string }
  >();
  for (const job of jobRows) {
    if (!latestJobByDocument.has(job.documentId)) {
      latestJobByDocument.set(job.documentId, {
        jobId: job.jobId,
        status: job.status,
      });
    }
  }

  const rows = await db
    .select({
      documentId: documentInsights.documentId,
      documentInsightId: documentInsights.jobId,
      sourceJobId: documentProcessingJobs.id,
      extractedText: documentInsights.extractedText,
      markdown: documentInsights.markdown,
      extractedTextStorageKey: documentInsights.extractedTextStorageKey,
      markdownStorageKey: documentInsights.markdownStorageKey,
      updatedAt: documentInsights.updatedAt,
      insightMetadata: documentInsights.insightMetadata,
      reviewedAt: documentInsights.reviewedAt,
      reviewedBy: documentInsights.reviewedBy,
      reviewerRole: user.role,
      reviewerIsProfessional: user.isProfessional,
    })
    .from(documentInsights)
    .innerJoin(
      documentProcessingJobs,
      and(
        eq(documentProcessingJobs.id, documentInsights.jobId),
        eq(documentProcessingJobs.documentId, documentInsights.documentId),
        eq(documentProcessingJobs.patientId, documentInsights.patientId),
      ),
    )
    .leftJoin(user, eq(documentInsights.reviewedBy, user.id))
    .where(inArray(documentInsights.documentId, [...documentIds]))
    .orderBy(
      desc(documentInsights.updatedAt),
      desc(documentInsights.createdAt),
      desc(documentInsights.jobId),
    );

  const latest = new Map<string, (typeof rows)[number]>();
  for (const row of rows) {
    const latestJob = latestJobByDocument.get(row.documentId);
    if (
      !latestJob ||
      latestJob.jobId !== row.documentInsightId ||
      latestJob.status !== "completed" ||
      !isClinicianVerifiedSourceFact(row)
    ) {
      continue;
    }
    if (!latest.has(row.documentId)) {
      latest.set(row.documentId, row);
    }
  }

  return new Map(
    [...latest.entries()].map(([documentId, row]) => [
      documentId,
      {
        documentInsightId: row.documentInsightId,
        sourceJobId: row.sourceJobId,
        extractedText: row.extractedText,
        markdown: row.markdown,
        extractedTextStorageKey: row.extractedTextStorageKey,
        markdownStorageKey: row.markdownStorageKey,
        updatedAt: row.updatedAt,
      },
    ]),
  );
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

  const r2 = getR2Binding();
  const resolvedDocs = await Promise.all(
    candidateDocs.map(async (doc) => {
      const insight = insights.get(doc.id);
      const text = insight
        ? await readInsightTextArtifacts({ r2, insight })
        : null;
      const extractedText = text?.markdown ?? text?.extractedText ?? null;
      const contentChecksum = extractedText
        ? await sha256Hex(extractedText)
        : null;
      return {
        ...doc,
        documentInsightId: insight?.documentInsightId ?? null,
        sourceJobId: insight?.sourceJobId ?? null,
        extractedText,
        contentChecksum,
        insightUpdatedAt: insight?.updatedAt ?? null,
      };
    }),
  );

  const pathology = resolvedDocs.find(
    (doc) => isPathologyCandidate(doc) && Boolean(doc.extractedText),
  );
  const genomics = resolvedDocs.find(
    (doc) =>
      doc.id !== pathology?.id &&
      isGenomicsCandidate(doc) &&
      Boolean(doc.extractedText),
  );

  return {
    pathologyReport: pathology
      ? {
          documentId: pathology.id,
          documentInsightId: pathology.documentInsightId ?? undefined,
          sourceJobId: pathology.sourceJobId ?? undefined,
          documentVersion: pathology.version,
          documentChecksum: pathology.checksum,
          contentChecksum: pathology.contentChecksum ?? undefined,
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
          documentInsightId: genomics.documentInsightId ?? undefined,
          sourceJobId: genomics.sourceJobId ?? undefined,
          documentVersion: genomics.version,
          documentChecksum: genomics.checksum,
          contentChecksum: genomics.contentChecksum ?? undefined,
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

export async function getTumorBoardSourceSummaries(
  patientId: string,
): Promise<TumorBoardSourceSummaries> {
  const sources = await getTumorBoardSources(patientId);
  const summarize = (
    source: TumorBoardSourceDocument | null,
  ): TumorBoardSourceSummary | null =>
    source
      ? {
          documentId: source.documentId,
          title: source.title,
          documentType: source.documentType,
          uploadedAt: source.uploadedAt,
          updatedAt: source.updatedAt,
        }
      : null;

  return {
    pathologyReport: summarize(sources.pathologyReport),
    genomicsReport: summarize(sources.genomicsReport),
  };
}

async function loadVerifiedTumorBoardSource(input: {
  patientId: string;
  source: TumorBoardSourceDocument;
  role: "pathology" | "genomics";
}): Promise<TumorBoardSourceDocument> {
  const conditions = [
    eq(documents.id, input.source.documentId),
    eq(documents.patientId, input.patientId),
    eq(documents.status, "ready"),
    eq(documentInsights.documentId, input.source.documentId),
    eq(documentInsights.patientId, input.patientId),
    eq(documentProcessingJobs.status, "completed"),
  ];
  if (input.source.documentInsightId) {
    conditions.push(eq(documentInsights.jobId, input.source.documentInsightId));
  }

  const [row] = await db
    .select({
      documentId: documents.id,
      documentInsightId: documentInsights.jobId,
      sourceJobId: documentProcessingJobs.id,
      documentVersion: documents.version,
      documentChecksum: documents.checksum,
      title: documents.title,
      documentType: documents.documentType,
      uploadedAt: documents.uploadedAt,
      documentUpdatedAt: documents.updatedAt,
      insightUpdatedAt: documentInsights.updatedAt,
      extractedText: documentInsights.extractedText,
      markdown: documentInsights.markdown,
      extractedTextStorageKey: documentInsights.extractedTextStorageKey,
      markdownStorageKey: documentInsights.markdownStorageKey,
      insightMetadata: documentInsights.insightMetadata,
      reviewedAt: documentInsights.reviewedAt,
      reviewedBy: documentInsights.reviewedBy,
      reviewerRole: user.role,
      reviewerIsProfessional: user.isProfessional,
    })
    .from(documentInsights)
    .innerJoin(
      documents,
      and(
        eq(documents.id, documentInsights.documentId),
        eq(documents.patientId, documentInsights.patientId),
      ),
    )
    .innerJoin(
      documentProcessingJobs,
      and(
        eq(documentProcessingJobs.id, documentInsights.jobId),
        eq(documentProcessingJobs.documentId, documentInsights.documentId),
        eq(documentProcessingJobs.patientId, documentInsights.patientId),
      ),
    )
    .leftJoin(user, eq(documentInsights.reviewedBy, user.id))
    .where(and(...conditions))
    .orderBy(
      desc(documentInsights.updatedAt),
      desc(documentInsights.createdAt),
      desc(documentInsights.jobId),
    )
    .limit(1);

  if (!row) {
    throw new Error(
      `Selected ${input.role} source is no longer available as a completed insight`,
    );
  }

  if (!isClinicianVerifiedSourceFact(row)) {
    throw new Error(
      `Selected ${input.role} source is awaiting fact-by-fact clinician verification`,
    );
  }

  const [latestJob] = await db
    .select({
      id: documentProcessingJobs.id,
      status: documentProcessingJobs.status,
    })
    .from(documentProcessingJobs)
    .where(
      and(
        eq(documentProcessingJobs.documentId, input.source.documentId),
        eq(documentProcessingJobs.patientId, input.patientId),
      ),
    )
    .orderBy(
      desc(documentProcessingJobs.queuedAt),
      desc(documentProcessingJobs.updatedAt),
      desc(documentProcessingJobs.id),
    )
    .limit(1);

  if (
    !latestJob ||
    latestJob.id !== row.sourceJobId ||
    latestJob.status !== "completed"
  ) {
    throw new Error(
      `Selected ${input.role} source is stale because a newer processing job exists`,
    );
  }

  const roleMatches =
    input.role === "pathology"
      ? isPathologyCandidate(row)
      : isGenomicsCandidate(row);
  if (!roleMatches) {
    throw new Error(`Selected document is not a verified ${input.role} source`);
  }

  const text = await readInsightTextArtifacts({
    r2: getR2Binding(),
    insight: row,
  });
  const extractedText = text.markdown ?? text.extractedText ?? null;
  if (!extractedText) {
    throw new Error(`Selected ${input.role} source has no extracted content`);
  }

  const contentChecksum = await sha256Hex(extractedText);
  if (
    (input.source.sourceJobId != null &&
      input.source.sourceJobId !== row.sourceJobId) ||
    (input.source.documentVersion != null &&
      input.source.documentVersion !== row.documentVersion) ||
    (input.source.documentChecksum != null &&
      input.source.documentChecksum !== row.documentChecksum) ||
    (input.source.contentChecksum != null &&
      input.source.contentChecksum !== contentChecksum)
  ) {
    throw new Error(
      `Selected ${input.role} source changed before the task could be queued`,
    );
  }

  return {
    documentId: row.documentId,
    documentInsightId: row.documentInsightId,
    sourceJobId: row.sourceJobId,
    documentVersion: row.documentVersion,
    documentChecksum: row.documentChecksum,
    contentChecksum,
    title: row.title,
    documentType: row.documentType,
    uploadedAt: toIsoString(row.uploadedAt),
    updatedAt:
      toIsoString(row.insightUpdatedAt) ?? toIsoString(row.documentUpdatedAt),
    extractedText,
  };
}

function toPinnedSourceReference(
  source: TumorBoardSourceDocument,
): MolecularTumorBoardSourceReference {
  if (
    !source.documentInsightId ||
    !source.sourceJobId ||
    source.documentVersion == null ||
    !source.documentChecksum ||
    !source.contentChecksum
  ) {
    throw new Error("Molecular tumor board source identity is incomplete");
  }

  return {
    documentId: source.documentId,
    insightId: source.documentInsightId,
    sourceJobId: source.sourceJobId,
    documentVersion: source.documentVersion,
    documentChecksum: source.documentChecksum,
    contentChecksum: source.contentChecksum,
  };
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
      agent: payload?.agent ?? report?.agent ?? null,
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
    };
  });
}

export async function deriveTumorBoardInputHash(input: {
  pathologyText: string;
  genomicsText: string;
  pathologySource?: MolecularTumorBoardSourceReference;
  genomicsSource?: MolecularTumorBoardSourceReference;
  agent: string;
  language: string;
  promptVersion: number;
}): Promise<string> {
  const combined = JSON.stringify({
    pathology: input.pathologyText,
    genomics: input.genomicsText,
    pathologySource: input.pathologySource,
    genomicsSource: input.genomicsSource,
    agent: input.agent,
    language: input.language,
    version: input.promptVersion,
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

    const ensured = await ensureClaimableLlmJob(db, {
      id: input.taskId,
      worker: "molecular-tumor-board",
      jobType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
      patientId: input.patientId,
      requestedBy: input.patientId,
      phase: "default",
      priority: "interactive",
      maxAttempts: 5,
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

    await env.MOLECULAR_TUMOR_BOARD_QUEUE.send(
      createLlmJobQueueMessage({
        jobId: input.taskId,
        worker: "molecular-tumor-board",
        jobType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
        phase: ensured.job.phase,
        attempt: ensured.job.attempt,
      }),
    );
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

  const selectedPathology = input.sources.pathologyReport;
  const selectedGenomics = input.sources.genomicsReport;
  if (!selectedPathology || !selectedGenomics) {
    throw new Error(
      "Molecular Tumor Board requires both a pathology report and a genomic/mutation report.",
    );
  }
  if (selectedPathology.documentId === selectedGenomics.documentId) {
    throw new Error(
      "Molecular Tumor Board requires two distinct source documents.",
    );
  }

  const [pathology, genomics] = await Promise.all([
    loadVerifiedTumorBoardSource({
      patientId: input.patientId,
      source: selectedPathology,
      role: "pathology",
    }),
    loadVerifiedTumorBoardSource({
      patientId: input.patientId,
      source: selectedGenomics,
      role: "genomics",
    }),
  ]);
  const pathologySource = toPinnedSourceReference(pathology);
  const genomicsSource = toPinnedSourceReference(genomics);

  const agent = input.agent ?? DEFAULT_MOLECULAR_TUMOR_BOARD_MODEL;
  const promptVersion = resolvePromptVersion(env);
  const runtimeV2Enabled = isMtbRuntimeV2Enabled(env);
  const suppliedTaskId = normalizeSuppliedMolecularTumorBoardTaskId(
    input.taskId,
  );
  const paymentMode = input.paymentMode ?? "charge";
  const inputHash = await deriveTumorBoardInputHash({
    pathologyText: pathology.extractedText,
    genomicsText: genomics.extractedText,
    pathologySource,
    genomicsSource,
    agent,
    language: input.language,
    promptVersion,
  });

  if (suppliedTaskId) {
    const [existingSuppliedTask] = await db
      .select({
        id: aiTasks.id,
        status: aiTasks.status,
        idempotencyKey: aiTasks.idempotencyKey,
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
      if (existingSuppliedTask.idempotencyKey !== inputHash) {
        throw new Error(
          "Supplied molecular tumor board task does not match the selected source versions",
        );
      }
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
        language: existing.language as LanguageCode,
        sourceDocuments: {
          pathologyDocumentId: existing.pathologyDocumentId,
          genomicsDocumentId: existing.genomicsDocumentId,
          pathologySource,
          genomicsSource,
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

  // Check for any existing task with the same inputs (idempotency key)
  // This handles in-flight tasks as well as failed tasks that are being retried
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

  if (existingTask) {
    // If the task failed, we can retry it by resetting its status
    if (existingTask.status === "failed") {
      const now = new Date();
      const payload: MolecularTumorBoardPayload = {
        agent,
        promptVersion,
        language: input.language,
        sourceDocuments: {
          pathologyDocumentId: pathology.documentId,
          genomicsDocumentId: genomics.documentId,
          pathologySource,
          genomicsSource,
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
            maxAttempts: 5,
            idempotencyKey: inputHash,
            payload,
            availableAt: now,
            queuedAt: now,
            legacyTable: "ai_tasks",
            legacyJobId: existingTask.id,
          })
        : null;

      if (ensuredCanonicalJob && !ensuredCanonicalJob.shouldEnqueue) {
        return { taskId: existingTask.id, status: existingTask.status };
      }

      await db.batch([
        db
          .update(aiTasks)
          .set({
            status: "queued",
            lastError: null,
            attempts: 0,
            idempotencyKey: inputHash,
            payload: JSON.stringify(payload),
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
      ]);

      if (runtimeV2Enabled) {
        if (!ensuredCanonicalJob) {
          throw new Error(
            `Missing canonical molecular tumor board retry state for task ${existingTask.id}`,
          );
        }
        const message = createLlmJobQueueMessage({
          jobId: existingTask.id,
          worker: "molecular-tumor-board",
          jobType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
          phase: ensuredCanonicalJob.job.phase,
          attempt: ensuredCanonicalJob.job.attempt,
        });
        await env.MOLECULAR_TUMOR_BOARD_QUEUE.send(message);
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

    // For queued, processing, or completed, return the existing status
    return { taskId: existingTask.id, status: existingTask.status };
  }

  const now = new Date();
  const taskId = suppliedTaskId ?? crypto.randomUUID();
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
      language: input.language,
      sourceDocuments: {
        pathologyDocumentId: pathology.documentId,
        genomicsDocumentId: genomics.documentId,
        pathologySource,
        genomicsSource,
      },
    };

    await db.batch([
      db.insert(aiTasks).values({
        id: taskId,
        patientId: input.patientId,
        taskType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
        status: "queued",
        priority: "interactive",
        attempts: 0,
        lastError: null,
        idempotencyKey: inputHash,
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
        createdAt: now,
        updatedAt: now,
      }),
    ]);

    if (runtimeV2Enabled) {
      await createLlmJob(db, {
        id: taskId,
        worker: "molecular-tumor-board",
        jobType: MOLECULAR_TUMOR_BOARD_TASK_TYPE,
        patientId: input.patientId,
        requestedBy: input.patientId,
        phase: "default",
        priority: "interactive",
        maxAttempts: 5,
        idempotencyKey: inputHash,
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
