import { and, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";

import { normalizeBiomarkerName } from "~/lib/clinical/biomarkers";
import type {
  LabResultCategory,
  LabResultRelevanceReason,
} from "~/lib/clinical/lab-results";
import { classifyLabResult } from "~/lib/clinical/lab-results";
import { standardizeBiomarker } from "~/lib/clinical/unit-conversion";
import { db } from "~/lib/database/db.server";
import {
  assistantSessions,
  assistantUsageDaily,
  biomarkerResults,
  documentAnnotations,
  documentAuditEntries,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documentRecoveryBatches,
  documents,
  guidelineAnalysisRuns,
  guidelineJobs,
  patientProfiles,
  patientSelfReports,
  timelineEvents,
  todo,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";
import type { DocumentAnnotationRecord } from "~/lib/services/document-annotations.server";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import { logger } from "~/lib/utils/logger.server";

type DocumentJobStatus = (typeof documentProcessingJobs.$inferSelect)["status"];
type DocumentPriority = (typeof documents.$inferSelect)["priority"];
export type DocumentStatus = (typeof documents.$inferSelect)["status"];
type AssistantSession = typeof assistantSessions.$inferSelect;
type AssistantUsageRow = typeof assistantUsageDaily.$inferSelect;
type GuidelineJobRow = typeof guidelineJobs.$inferSelect;
type GuidelineAnalysisRow = typeof guidelineAnalysisRuns.$inferSelect;
export type DocumentStatusSummary = {
  total: number;
  perStatus: Record<DocumentStatus, number>;
};

export type PatientDocumentSummary = {
  id: string;
  title: string | null;
  documentType: string | null;
  documentDate: string | null;
  sourceType: string;
  pageCount: number | null;
  status: DocumentStatus;
  priority: DocumentPriority;
  uploadedAt: string;
  storageKey: string;
  checksum: string;
  latestJob?: {
    id: string;
    status: DocumentJobStatus;
    currentStage: string | null;
    queuedAt: string;
    completedAt: string | null;
    attempts: number;
    lastError: string | null;
  };
  insight?: {
    summary: string | null;
    highlights: string[];
    tokenCount: number | null;
  };
};

export type PatientTimelineEvent = {
  id: string;
  eventType: string;
  eventDate: string;
  title: string;
  description: string;
  documentId: string | null;
};

export type PatientLabResultReading = {
  id: string;
  biomarker: string;
  resultType: "numeric" | "qualitative";
  value: number | null;
  stringValue: string | null;
  unit: string;
  referenceMin: number | null;
  referenceMax: number | null;
  isFlagged: boolean;
  observedAt: string;
  documentId: string | null;
  category: LabResultCategory;
  relevanceReasons: LabResultRelevanceReason[];
  sourcePanel: string | null;
  clinicalNote: string | null;
};

export type PatientBiomarkerReading = PatientLabResultReading;

export type PatientSelfReport = {
  id: string;
  recordedAt: string;
  category: string;
  symptom: string | null;
  severity: string | null;
  notes: string | null;
};

export type PatientTodo = {
  id: string;
  title: string;
  completed: boolean;
  dueDate: string | null;
  priority: "low" | "normal" | "high" | "urgent";
  category:
    | "medication"
    | "appointment"
    | "exercise"
    | "diet"
    | "lab_work"
    | "other";
  notes: string | null;
  createdAt: string;
};

export type PatientOverviewMetrics = {
  totalDocuments: number;
  pendingDocuments: number;
  readyDocuments: number;
  timelineEventsTracked: number;
  upcomingEvents: number;
  trackedBiomarkers: number;
  assistantPromptsThisWeek: number;
  selfReportsThisWeek: number;
  pendingTodos: number;
  overdueTodos: number;
};

export type PatientOverviewData = {
  patient: {
    id: string;
    name: string;
    preferredName: string | null;
  };
  metrics: PatientOverviewMetrics;
  recentDocuments: PatientDocumentSummary[];
  recentTimeline: PatientTimelineEvent[];
  biomarkerHighlights: PatientBiomarkerReading[];
  selfReportHighlights: PatientSelfReport[];
  todos: PatientTodo[];
  assistantSummary: {
    lastSessionAt: string | null;
    activeSession: boolean;
  };
  guidelineStatus: {
    state:
      | "not_started"
      | "queued"
      | "processing"
      | "pending"
      | "completed"
      | "failed";
    guidelineId: string | null;
    updatedAt: string | null;
  };
};

export type DocumentsQueryOptions = {
  limit?: number;
  status?: DocumentStatus;
};

function toEpochMillis(value: unknown) {
  if (value == null) return null;
  if (typeof value === "number") {
    return value < 1_000_000_000_000 ? value * 1000 : value;
  }
  if (typeof value === "string") {
    const numeric = Number(value);
    if (!Number.isNaN(numeric)) {
      return numeric < 1_000_000_000_000 ? numeric * 1000 : numeric;
    }
    const parsed = Date.parse(value);
    if (!Number.isNaN(parsed)) {
      return parsed;
    }
  }
  if (value instanceof Date) {
    return value.getTime();
  }
  return null;
}

function toIsoString(value: unknown) {
  const epochMillis = toEpochMillis(value);
  return epochMillis ? new Date(epochMillis).toISOString() : null;
}

function safeParseJson<T>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch (error) {
    console.warn("Failed to parse JSON payload", { error });
    return null;
  }
}

function normalizeClinicalImplications(
  value: string | null | undefined,
): string | null {
  if (typeof value !== "string") {
    return null;
  }
  const normalized = value.trim();
  if (!normalized) {
    return null;
  }
  return normalized.slice(0, 10_000);
}

function determineGuidelineStatus(
  job: GuidelineJobRow | undefined,
  run: GuidelineAnalysisRow | undefined,
): PatientOverviewData["guidelineStatus"] {
  const runCompletedAfterJob =
    job &&
    job.status !== "completed" &&
    run?.status === "completed" &&
    run.generatedAt.getTime() >= job.queuedAt.getTime() &&
    (job.resultId === run.id ||
      (job.guidelineId === run.guidelineId &&
        job.contextHash === run.contextHash &&
        job.language === run.language &&
        job.audience === run.audience));

  if (runCompletedAfterJob && run) {
    return {
      state: "completed",
      guidelineId: run.guidelineId,
      updatedAt: toIsoString(run.generatedAt),
    };
  }

  if (job && job.status !== "completed") {
    return {
      state: job.status,
      guidelineId: job.guidelineId ?? null,
      updatedAt: job.startedAt
        ? toIsoString(job.startedAt)
        : toIsoString(job.queuedAt),
    };
  }

  if (run) {
    const state = run.status === "pending" ? "processing" : run.status;
    return {
      state,
      guidelineId: run.guidelineId,
      updatedAt: toIsoString(run.generatedAt),
    };
  }

  if (job) {
    return {
      state: job.status,
      guidelineId: job.guidelineId ?? null,
      updatedAt: toIsoString(job.completedAt),
    };
  }

  return {
    state: "not_started",
    guidelineId: null,
    updatedAt: null,
  };
}

export async function getPatientGuidelineStatus(
  patientId: string,
  language?: LanguageCode,
  audience: GuidelineAnalysisRow["audience"] = "patient",
) {
  const runWhere = language
    ? and(
        eq(guidelineAnalysisRuns.patientId, patientId),
        eq(guidelineAnalysisRuns.audience, audience),
        eq(
          sql<string>`coalesce(${guidelineAnalysisRuns.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      )
    : and(
        eq(guidelineAnalysisRuns.patientId, patientId),
        eq(guidelineAnalysisRuns.audience, audience),
      );
  const jobWhere = language
    ? and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.audience, audience),
        eq(guidelineJobs.type, "analysis"),
        eq(
          sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      )
    : and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.audience, audience),
        eq(guidelineJobs.type, "analysis"),
      );

  const [latestGuidelineRun, latestGuidelineJob] = await Promise.all([
    db.query.guidelineAnalysisRuns.findFirst({
      where: runWhere,
      orderBy: (run, { desc: orderDesc }) => [
        orderDesc(run.generatedAt),
        orderDesc(run.createdAt),
      ],
    }),
    db.query.guidelineJobs.findFirst({
      where: jobWhere,
      orderBy: (job, { desc: orderDesc }) => [orderDesc(job.queuedAt)],
    }),
  ]);

  return determineGuidelineStatus(
    latestGuidelineJob ?? undefined,
    latestGuidelineRun ?? undefined,
  );
}

function reduceLatestJobs(
  rows: Array<{
    id: string;
    documentId: string;
    status: DocumentJobStatus;
    currentStage: string | null;
    queuedAt: Date | number | string | null;
    completedAt: Date | number | string | null;
    attempts: number;
    lastError: string | null;
  }>,
) {
  const map = new Map<string, PatientDocumentSummary["latestJob"]>();
  for (const row of rows) {
    if (map.has(row.documentId)) {
      continue;
    }
    map.set(row.documentId, {
      id: row.id,
      status: row.status,
      currentStage: row.currentStage,
      queuedAt: toIsoString(row.queuedAt) ?? new Date().toISOString(),
      completedAt: toIsoString(row.completedAt),
      attempts: row.attempts,
      lastError: row.lastError,
    });
  }
  return map;
}

function reduceInsights(
  rows: Array<{
    documentId: string;
    summary: string | null;
    highlights: string | null;
    tokenCount: number | null;
    updatedAt?: Date | string | number | null;
  }>,
) {
  const map = new Map<string, PatientDocumentSummary["insight"]>();
  for (const row of rows) {
    if (map.has(row.documentId)) {
      continue;
    }
    map.set(row.documentId, {
      summary: row.summary,
      highlights: safeParseJson<string[]>(row.highlights) ?? [],
      tokenCount: row.tokenCount,
    });
  }
  return map;
}

export async function getPatientDocuments(
  patientId: string,
  { limit = 50, status }: DocumentsQueryOptions = {},
): Promise<PatientDocumentSummary[]> {
  const baseWhere = eq(documents.patientId, patientId);
  const where = status
    ? and(baseWhere, eq(documents.status, status))
    : baseWhere;

  const rows = await db.query.documents.findMany({
    where,
    orderBy: (document, { desc: orderDesc }) => [
      orderDesc(document.uploadedAt),
      orderDesc(document.createdAt),
    ],
    limit,
  });

  if (rows.length === 0) {
    return [];
  }

  const documentIds = rows.map((row) => row.id);

  const [jobRows, insightRows, recoveryBatchRows] = await Promise.all([
    db
      .select({
        id: documentProcessingJobs.id,
        documentId: documentProcessingJobs.documentId,
        status: documentProcessingJobs.status,
        currentStage: documentProcessingJobs.currentStage,
        queuedAt: documentProcessingJobs.queuedAt,
        completedAt: documentProcessingJobs.completedAt,
        attempts: documentProcessingJobs.attempts,
        lastError: documentProcessingJobs.lastError,
      })
      .from(documentProcessingJobs)
      .where(inArray(documentProcessingJobs.documentId, documentIds))
      .orderBy(desc(documentProcessingJobs.queuedAt)),
    db
      .select({
        documentId: documentInsights.documentId,
        summary: documentInsights.summary,
        highlights: documentInsights.highlights,
        tokenCount: documentInsights.tokenCount,
      })
      .from(documentInsights)
      .where(inArray(documentInsights.documentId, documentIds))
      .orderBy(desc(documentInsights.updatedAt)),
    db
      .select({
        recoveredDocumentId: documentRecoveryBatches.recoveredDocumentId,
        pageCount: documentRecoveryBatches.pageCount,
      })
      .from(documentRecoveryBatches)
      .where(inArray(documentRecoveryBatches.recoveredDocumentId, documentIds)),
  ]);

  const latestJobMap = reduceLatestJobs(jobRows);
  const insightMap = reduceInsights(insightRows);
  const recoveryBatchByDocumentId = new Map(
    recoveryBatchRows.map((row) => [row.recoveredDocumentId, row]),
  );

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    documentType: row.documentType,
    documentDate: row.documentDate ?? null,
    sourceType: row.sourceType,
    pageCount: recoveryBatchByDocumentId.get(row.id)?.pageCount ?? null,
    status: row.status,
    priority: row.priority,
    uploadedAt:
      toIsoString(row.uploadedAt) ?? new Date(row.createdAt).toISOString(),
    storageKey: row.storageKey,
    checksum: row.checksum,
    latestJob: latestJobMap.get(row.id),
    insight: insightMap.get(row.id),
  }));
}

export type DocumentAnnotation = DocumentAnnotationRecord;

export async function getPatientDocumentDetail(
  patientId: string,
  documentId: string,
) {
  const document = await db.query.documents.findFirst({
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
    ),
  });

  if (!document) {
    return null;
  }

  const [jobs, insightRows, auditTrail, entities, annotations] =
    await Promise.all([
      db
        .select({
          id: documentProcessingJobs.id,
          status: documentProcessingJobs.status,
          currentStage: documentProcessingJobs.currentStage,
          jobType: documentProcessingJobs.jobType,
          priority: documentProcessingJobs.priority,
          queuedAt: documentProcessingJobs.queuedAt,
          startedAt: documentProcessingJobs.startedAt,
          completedAt: documentProcessingJobs.completedAt,
          attempts: documentProcessingJobs.attempts,
          lastError: documentProcessingJobs.lastError,
        })
        .from(documentProcessingJobs)
        .where(
          and(
            eq(documentProcessingJobs.documentId, documentId),
            eq(documentProcessingJobs.patientId, patientId),
          ),
        )
        .orderBy(desc(documentProcessingJobs.queuedAt)),
      db
        .select({
          documentId: documentInsights.documentId,
          summary: documentInsights.summary,
          clinicalImplications: documentInsights.clinicalImplications,
          highlights: documentInsights.highlights,
          tokenCount: documentInsights.tokenCount,
          extractedText: documentInsights.extractedText,
          markdown: documentInsights.markdown,
          extractionMethod: documentInsights.extractionMethod,
          extractionMetadata: documentInsights.extractionMetadata,
          insightMetadata: documentInsights.insightMetadata,
          reviewedAt: documentInsights.reviewedAt,
          reviewedBy: documentInsights.reviewedBy,
          createdAt: documentInsights.createdAt,
          updatedAt: documentInsights.updatedAt,
        })
        .from(documentInsights)
        .where(eq(documentInsights.documentId, documentId))
        .orderBy(desc(documentInsights.updatedAt))
        .limit(1),
      db.query.documentAuditEntries.findMany({
        where: eq(documentAuditEntries.documentId, documentId),
        orderBy: (entry, { desc: orderDesc }) => [orderDesc(entry.createdAt)],
      }),
      db.query.documentEntities.findMany({
        where: eq(documentEntities.documentId, documentId),
      }),
      db
        .select({
          id: documentAnnotations.id,
          excerpt: documentAnnotations.excerpt,
          body: documentAnnotations.body,
          authorId: documentAnnotations.authorId,
          createdAt: documentAnnotations.createdAt,
          updatedAt: documentAnnotations.updatedAt,
        })
        .from(documentAnnotations)
        .where(eq(documentAnnotations.documentId, documentId))
        .orderBy(desc(documentAnnotations.createdAt)),
    ]);

  const insight = insightRows.at(0);
  const insightHighlights = insight?.highlights
    ? (safeParseJson<string[]>(insight.highlights) ?? [])
    : [];
  const extractionMetadata = insight?.extractionMetadata
    ? (safeParseJson<Record<string, unknown>>(insight.extractionMetadata) ??
      null)
    : null;
  const insightMetadata = insight?.insightMetadata
    ? (safeParseJson<Record<string, unknown>>(insight.insightMetadata) ?? null)
    : null;
  const clinicalImplications =
    normalizeClinicalImplications(insight?.clinicalImplications) ??
    normalizeClinicalImplications(
      typeof insightMetadata?.clinicalImplications === "string"
        ? insightMetadata.clinicalImplications
        : null,
    );

  const normalizedDocument = {
    ...document,
    uploadedAt: toIsoString(document.uploadedAt),
    archivedAt: toIsoString(document.archivedAt),
    createdAt: toIsoString(document.createdAt),
    updatedAt: toIsoString(document.updatedAt),
  };

  return {
    document: normalizedDocument,
    jobs: jobs.map((job) => ({
      ...job,
      queuedAt: toIsoString(job.queuedAt),
      startedAt: toIsoString(job.startedAt),
      completedAt: toIsoString(job.completedAt),
    })),
    insight: insight
      ? {
          documentId: insight.documentId,
          summary: insight.summary,
          highlights: insightHighlights,
          tokenCount: insight.tokenCount,
          extractedText: insight.extractedText,
          markdown: insight.markdown,
          extractionMethod: insight.extractionMethod,
          extractionMetadata,
          insightMetadata,
          clinicalImplications,
          reviewedAt: toIsoString(insight.reviewedAt),
          reviewedBy: insight.reviewedBy,
          createdAt: toIsoString(insight.createdAt),
          updatedAt: toIsoString(insight.updatedAt),
        }
      : null,
    auditTrail: auditTrail.map((entry) => ({
      ...entry,
      createdAt: toIsoString(entry.createdAt),
    })),
    entities: entities.map((entity) => ({
      ...entity,
      createdAt: toIsoString(entity.createdAt),
      updatedAt: toIsoString(entity.updatedAt),
    })),
    annotations: annotations.map((annotation) => ({
      id: annotation.id,
      excerpt: annotation.excerpt,
      body: annotation.body,
      authorId: annotation.authorId,
      createdAt: toIsoString(annotation.createdAt) ?? new Date().toISOString(),
      updatedAt: toIsoString(annotation.updatedAt) ?? new Date().toISOString(),
    })),
  };
}

export async function getPatientTimeline(
  patientId: string,
  { limit = 50 }: { limit?: number } = {},
): Promise<PatientTimelineEvent[]> {
  const rows = await db.query.timelineEvents.findMany({
    where: eq(timelineEvents.patientId, patientId),
    orderBy: (event, { desc: orderDesc }) => [
      orderDesc(event.eventDate),
      orderDesc(event.createdAt),
    ],
    limit,
  });

  return rows.map((row) => ({
    id: row.id,
    eventType: row.eventType,
    eventDate: row.eventDate,
    title: row.title,
    description: row.description,
    documentId: row.documentId,
  }));
}

function parseLabResultReasons(
  value: string | null,
): LabResultRelevanceReason[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is LabResultRelevanceReason =>
        entry === "outside_range" ||
        entry === "oncology_relevant" ||
        entry === "cancer_care_monitoring",
    );
  } catch {
    return [];
  }
}

function mapLabResultRow(
  row: typeof biomarkerResults.$inferSelect,
): PatientLabResultReading {
  return {
    id: row.id,
    biomarker: row.biomarker,
    resultType: row.resultType,
    value: row.value,
    stringValue: row.stringValue,
    unit: row.unit,
    referenceMin: row.referenceMin,
    referenceMax: row.referenceMax,
    isFlagged: Boolean(row.isFlagged),
    observedAt: row.observedAt,
    documentId: row.documentId,
    category: row.category as LabResultCategory,
    relevanceReasons: parseLabResultReasons(row.relevanceReasons),
    sourcePanel: row.sourcePanel,
    clinicalNote: row.clinicalNote,
  };
}

function isLegacyRelevantLabResult(
  row: typeof biomarkerResults.$inferSelect,
): boolean {
  const reasons = parseLabResultReasons(row.relevanceReasons);
  if (row.documentId === null || reasons.length > 0) return true;
  if (row.category !== "other_relevant") return true;
  return classifyLabResult({
    name: row.biomarker,
    resultType: row.resultType,
    value: row.value,
    stringValue: row.stringValue,
    unit: row.unit,
    referenceMin: row.referenceMin,
    referenceMax: row.referenceMax,
  }).eligible;
}

function isCancerBiomarkerReading(reading: PatientLabResultReading): boolean {
  if (reading.category === "cancer_biomarker") return true;
  if (reading.relevanceReasons.includes("oncology_relevant")) return true;
  return (
    classifyLabResult({
      name: reading.biomarker,
      resultType: reading.resultType,
      value: reading.value,
      stringValue: reading.stringValue,
      unit: reading.unit,
      referenceMin: reading.referenceMin,
      referenceMax: reading.referenceMax,
    }).category === "cancer_biomarker"
  );
}

export async function getPatientLabResults(
  patientId: string,
  { limit = 100 }: { limit?: number } = {},
): Promise<PatientLabResultReading[]> {
  const rows = await db.query.biomarkerResults.findMany({
    where: eq(biomarkerResults.patientId, patientId),
    orderBy: (result, { desc: orderDesc }) => [
      orderDesc(result.observedAt),
      orderDesc(result.createdAt),
    ],
    limit,
  });

  return rows.filter(isLegacyRelevantLabResult).map(mapLabResultRow);
}

export async function getPatientCancerBiomarkers(
  patientId: string,
  { limit = 100 }: { limit?: number } = {},
): Promise<PatientLabResultReading[]> {
  const rows = await getPatientLabResults(patientId, { limit });
  return rows.filter(isCancerBiomarkerReading);
}

export async function getPatientAbnormalLabResults(
  patientId: string,
  { limit = 100 }: { limit?: number } = {},
): Promise<PatientLabResultReading[]> {
  const rows = await getPatientLabResults(patientId, { limit });
  return rows.filter(
    (row) => row.isFlagged || row.relevanceReasons.includes("outside_range"),
  );
}

export async function getPatientCancerCareMonitoringLabs(
  patientId: string,
  { limit = 100 }: { limit?: number } = {},
): Promise<PatientLabResultReading[]> {
  const rows = await getPatientLabResults(patientId, { limit });
  return rows.filter((row) =>
    row.relevanceReasons.includes("cancer_care_monitoring"),
  );
}

export async function getPatientBiomarkers(
  patientId: string,
  options: { limit?: number } = {},
): Promise<PatientBiomarkerReading[]> {
  return getPatientCancerBiomarkers(patientId, options);
}

export async function createBiomarkerReading(params: {
  patientId: string;
  biomarker: string;
  resultType: "numeric" | "qualitative";
  value?: number;
  stringValue?: string;
  unit?: string;
  referenceMin?: number | null;
  referenceMax?: number | null;
  observedAt: Date;
}): Promise<PatientBiomarkerReading> {
  const {
    patientId,
    biomarker,
    resultType,
    value,
    stringValue,
    unit,
    referenceMin,
    referenceMax,
    observedAt,
  } = params;

  const now = new Date();
  const observedAtKey = observedAt.toISOString().slice(0, 10);
  const entryId = crypto.randomUUID();

  let finalValue: number | null = null;
  let finalStringValue: string | null = null;
  let finalUnit = "";
  let finalReferenceMin: number | null = null;
  let finalReferenceMax: number | null = null;
  let isFlagged = false;

  if (resultType === "qualitative") {
    // Qualitative biomarkers - no standardization
    finalStringValue = stringValue ?? null;
    finalUnit = unit?.trim() ?? "";
  } else if (resultType === "numeric" && typeof value === "number") {
    // Numeric biomarkers - apply unit standardization
    const standardized = standardizeBiomarker(
      biomarker,
      value,
      unit?.trim() ?? "",
      referenceMin ?? null,
      referenceMax ?? null,
    );

    finalValue = standardized.value;
    finalUnit = standardized.unit;
    finalReferenceMin = standardized.referenceMin;
    finalReferenceMax = standardized.referenceMax;

    // Check if flagged
    isFlagged =
      finalReferenceMin != null &&
      finalReferenceMax != null &&
      (finalValue < finalReferenceMin || finalValue > finalReferenceMax);
  }

  const classification = classifyLabResult({
    name: biomarker,
    resultType,
    value: finalValue,
    stringValue: finalStringValue,
    unit: finalUnit,
    referenceMin: finalReferenceMin,
    referenceMax: finalReferenceMax,
  });

  await db.insert(biomarkerResults).values({
    id: entryId,
    patientId,
    biomarker,
    resultType,
    value: finalValue,
    stringValue: finalStringValue,
    unit: finalUnit,
    referenceMin: finalReferenceMin,
    referenceMax: finalReferenceMax,
    isFlagged,
    observedAt: observedAtKey,
    category: classification.category,
    relevanceReasons: JSON.stringify(classification.relevanceReasons),
    sourcePanel: null,
    clinicalNote: null,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after biomarker reading",
      {
        patientId,
        biomarkerId: entryId,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }

  return {
    id: entryId,
    biomarker,
    resultType,
    value: finalValue,
    stringValue: finalStringValue,
    unit: finalUnit,
    referenceMin: finalReferenceMin,
    referenceMax: finalReferenceMax,
    isFlagged,
    observedAt: observedAtKey,
    documentId: null,
    category: classification.category,
    relevanceReasons: classification.relevanceReasons,
    sourcePanel: null,
    clinicalNote: null,
  };
}

export async function updateBiomarkerReading(params: {
  id: string;
  patientId: string;
  biomarker: string;
  resultType: "numeric" | "qualitative";
  value?: number;
  stringValue?: string;
  unit?: string;
  referenceMin?: number | null;
  referenceMax?: number | null;
  observedAt: Date;
}): Promise<void> {
  const {
    id,
    patientId,
    biomarker,
    resultType,
    value,
    stringValue,
    unit,
    referenceMin,
    referenceMax,
    observedAt,
  } = params;

  const now = new Date();
  const observedAtKey = observedAt.toISOString().slice(0, 10);

  let finalValue: number | null = null;
  let finalStringValue: string | null = null;
  let finalUnit = "";
  let finalReferenceMin: number | null = null;
  let finalReferenceMax: number | null = null;
  let isFlagged = false;

  if (resultType === "qualitative") {
    finalStringValue = stringValue ?? null;
    finalUnit = unit?.trim() ?? "";
  } else if (resultType === "numeric" && typeof value === "number") {
    const standardized = standardizeBiomarker(
      biomarker,
      value,
      unit?.trim() ?? "",
      referenceMin ?? null,
      referenceMax ?? null,
    );

    finalValue = standardized.value;
    finalUnit = standardized.unit;
    finalReferenceMin = standardized.referenceMin;
    finalReferenceMax = standardized.referenceMax;

    isFlagged =
      finalReferenceMin != null &&
      finalReferenceMax != null &&
      (finalValue < finalReferenceMin || finalValue > finalReferenceMax);
  }

  const classification = classifyLabResult({
    name: biomarker,
    resultType,
    value: finalValue,
    stringValue: finalStringValue,
    unit: finalUnit,
    referenceMin: finalReferenceMin,
    referenceMax: finalReferenceMax,
  });

  await db
    .update(biomarkerResults)
    .set({
      biomarker,
      resultType,
      value: finalValue,
      stringValue: finalStringValue,
      unit: finalUnit,
      referenceMin: finalReferenceMin,
      referenceMax: finalReferenceMax,
      isFlagged,
      observedAt: observedAtKey,
      category: classification.category,
      relevanceReasons: JSON.stringify(classification.relevanceReasons),
      sourcePanel: null,
      clinicalNote: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(biomarkerResults.id, id),
        eq(biomarkerResults.patientId, patientId),
        isNull(biomarkerResults.documentId),
      ),
    );

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after biomarker update",
      {
        patientId,
        biomarkerId: id,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }
}

export async function deleteBiomarkerReading(
  id: string,
  patientId: string,
): Promise<void> {
  await db
    .delete(biomarkerResults)
    .where(
      and(
        eq(biomarkerResults.id, id),
        eq(biomarkerResults.patientId, patientId),
        isNull(biomarkerResults.documentId),
      ),
    );

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after biomarker deletion",
      {
        patientId,
        biomarkerId: id,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }
}

export async function createSelfReportEntry({
  patientId,
  category,
  recordedAt,
  symptom,
  severity,
  notes,
}: {
  patientId: string;
  category: string;
  recordedAt: Date;
  symptom: string | null;
  severity: string | null;
  notes: string | null;
}): Promise<PatientSelfReport> {
  const now = new Date();
  const entryId = crypto.randomUUID();
  const recordedAtIso = new Date(
    Date.UTC(
      recordedAt.getUTCFullYear(),
      recordedAt.getUTCMonth(),
      recordedAt.getUTCDate(),
    ),
  ).toISOString();

  await db.insert(patientSelfReports).values({
    id: entryId,
    patientId,
    category,
    symptom,
    severity,
    notes,
    recordedAt: recordedAtIso,
    metadata: null,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after self-report",
      {
        patientId,
        selfReportId: entryId,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }

  return {
    id: entryId,
    recordedAt: recordedAtIso,
    category,
    symptom,
    severity,
    notes,
  };
}

export async function updateSelfReportEntry(params: {
  id: string;
  patientId: string;
  category: string;
  recordedAt: Date;
  symptom: string | null;
  severity: string | null;
  notes: string | null;
}): Promise<void> {
  const { id, patientId, category, recordedAt, symptom, severity, notes } =
    params;

  const now = new Date();
  const recordedAtIso = new Date(
    Date.UTC(
      recordedAt.getUTCFullYear(),
      recordedAt.getUTCMonth(),
      recordedAt.getUTCDate(),
    ),
  ).toISOString();

  await db
    .update(patientSelfReports)
    .set({
      category,
      symptom,
      severity,
      notes,
      recordedAt: recordedAtIso,
      updatedAt: now,
    })
    .where(
      and(
        eq(patientSelfReports.id, id),
        eq(patientSelfReports.patientId, patientId),
      ),
    );

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after self-report update",
      {
        patientId,
        selfReportId: id,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }
}

export async function deleteSelfReportEntry(
  id: string,
  patientId: string,
): Promise<void> {
  await db
    .delete(patientSelfReports)
    .where(
      and(
        eq(patientSelfReports.id, id),
        eq(patientSelfReports.patientId, patientId),
      ),
    );

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after self-report deletion",
      {
        patientId,
        selfReportId: id,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }
}

export async function createTimelineEvent(params: {
  patientId: string;
  eventType: string;
  eventDate: Date;
  title: string;
  description: string;
}): Promise<PatientTimelineEvent> {
  const { patientId, eventType, eventDate, title, description } = params;

  const now = new Date();
  const entryId = crypto.randomUUID();
  const eventDateKey = eventDate.toISOString().slice(0, 10);

  await db.insert(timelineEvents).values({
    id: entryId,
    patientId,
    eventType,
    eventDate: eventDateKey,
    title,
    description,
    documentId: null,
    sourceJobId: null,
    metadata: null,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after timeline event",
      {
        patientId,
        timelineEventId: entryId,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }

  return {
    id: entryId,
    eventType,
    eventDate: eventDateKey,
    title,
    description,
    documentId: null,
  };
}

export async function deleteTimelineEvent(
  id: string,
  patientId: string,
): Promise<void> {
  await db
    .delete(timelineEvents)
    .where(
      and(
        eq(timelineEvents.id, id),
        eq(timelineEvents.patientId, patientId),
        isNull(timelineEvents.documentId),
      ),
    );

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after timeline event deletion",
      {
        patientId,
        timelineEventId: id,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }
}

export async function getPatientSelfReports(
  patientId: string,
  { limit = 30 }: { limit?: number } = {},
): Promise<PatientSelfReport[]> {
  const rows = await db.query.patientSelfReports.findMany({
    where: eq(patientSelfReports.patientId, patientId),
    orderBy: (report, { desc: orderDesc }) => [
      orderDesc(report.recordedAt),
      orderDesc(report.createdAt),
    ],
    limit,
  });

  return rows.map((row) => ({
    id: row.id,
    recordedAt: row.recordedAt,
    category: row.category,
    symptom: row.symptom,
    severity: row.severity,
    notes: row.notes,
  }));
}

function computeAssistantTotals(rows: AssistantUsageRow[]) {
  return rows.reduce(
    (acc, row) => {
      acc.prompts += row.prompts ?? 0;
      acc.responses += row.responses ?? 0;
      return acc;
    },
    { prompts: 0, responses: 0 },
  );
}

function countUpcomingEvents(rows: Array<{ eventDate: string }>) {
  const today = new Date().toISOString().slice(0, 10);
  return rows.filter((event) => event.eventDate >= today).length;
}

function uniqueBiomarkers(rows: Array<{ biomarker: string }>) {
  return new Set(rows.map((row) => normalizeBiomarkerName(row.biomarker))).size;
}

function calculateStartOfWeek(): string {
  const now = new Date();
  const day = now.getUTCDay();
  const diff = now.getUTCDate() - day;
  const start = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), diff),
  );
  return start.toISOString().slice(0, 10);
}

export async function getPatientDashboardOverview(
  patientId: string,
): Promise<PatientOverviewData> {
  const startOfWeek = calculateStartOfWeek();
  const startOfWeekDateTime = `${startOfWeek}T00:00:00.000Z`;
  const now = new Date();
  const nowIso = now.toISOString();

  const [
    profile,
    recentDocuments,
    timeline,
    timelineEventTotals,
    biomarkers,
    selfReports,
    selfReportsThisWeekTotals,
    assistantUsage,
    assistantSession,
    documentMetrics,
    todoCounts,
    todosData,
    latestGuidelineRun,
    latestGuidelineJob,
  ] = await Promise.all([
    db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, patientId),
    }),
    getPatientDocuments(patientId, { limit: 6 }),
    getPatientTimeline(patientId, { limit: 6 }),
    db
      .select({ total: sql<number>`count(*)` })
      .from(timelineEvents)
      .where(eq(timelineEvents.patientId, patientId)),
    getPatientLabResults(patientId, { limit: 6 }),
    getPatientSelfReports(patientId, { limit: 3 }),
    db
      .select({ total: sql<number>`count(*)` })
      .from(patientSelfReports)
      .where(
        and(
          eq(patientSelfReports.patientId, patientId),
          gte(patientSelfReports.recordedAt, startOfWeekDateTime),
        ),
      ),
    db
      .select()
      .from(assistantUsageDaily)
      .where(
        and(
          eq(assistantUsageDaily.patientId, patientId),
          gte(assistantUsageDaily.usageDate, startOfWeek),
        ),
      ),
    db.query.assistantSessions.findFirst({
      where: and(
        eq(assistantSessions.patientId, patientId),
        eq(assistantSessions.status, "active"),
      ),
      orderBy: (session, { desc: orderDesc }) => [
        orderDesc(session.lastActiveAt),
      ],
    }),
    db
      .select({
        total: sql<number>`count(*)`,
        pending: sql<number>`sum(CASE WHEN ${documents.status} in ('pending','processing') THEN 1 ELSE 0 END)`,
        ready: sql<number>`sum(CASE WHEN ${documents.status} = 'ready' THEN 1 ELSE 0 END)`,
      })
      .from(documents)
      .where(eq(documents.patientId, patientId)),
    db
      .select({
        pending: sql<number>`SUM(CASE WHEN ${todo.completed} = 0 THEN 1 ELSE 0 END)`,
        overdue: sql<number>`SUM(CASE WHEN ${todo.completed} = 0 AND ${todo.dueDate} IS NOT NULL AND ${todo.dueDate} < ${nowIso} THEN 1 ELSE 0 END)`,
      })
      .from(todo)
      .where(and(eq(todo.patientId, patientId), isNull(todo.deletedAt))),
    db
      .select()
      .from(todo)
      .where(and(eq(todo.patientId, patientId), isNull(todo.deletedAt)))
      .orderBy(desc(todo.dueDate), desc(todo.createdAt))
      .limit(6),
    db.query.guidelineAnalysisRuns.findFirst({
      where: and(
        eq(guidelineAnalysisRuns.patientId, patientId),
        eq(guidelineAnalysisRuns.audience, "patient"),
      ),
      orderBy: (run, { desc: orderDesc }) => [
        orderDesc(run.generatedAt),
        orderDesc(run.createdAt),
      ],
    }),
    db.query.guidelineJobs.findFirst({
      where: and(
        eq(guidelineJobs.patientId, patientId),
        eq(guidelineJobs.audience, "patient"),
        eq(guidelineJobs.type, "analysis"),
      ),
      orderBy: (job, { desc: orderDesc }) => [orderDesc(job.queuedAt)],
    }),
  ]);

  const metricsRow = documentMetrics.at(0);
  const total = metricsRow?.total ?? 0;
  const pending = metricsRow?.pending ?? 0;
  const ready = metricsRow?.ready ?? 0;
  const assistantTotals = computeAssistantTotals(assistantUsage);
  const totalTimelineEvents = timelineEventTotals.at(0)?.total ?? 0;
  const selfReportsThisWeek = selfReportsThisWeekTotals.at(0)?.total ?? 0;

  // Process todos
  const todos: PatientTodo[] = todosData.map((t) => ({
    id: t.id,
    title: t.title,
    completed: t.completed,
    dueDate: t.dueDate ? toIsoString(t.dueDate) : null,
    priority: t.priority,
    category: t.category,
    notes: t.notes,
    createdAt: toIsoString(t.createdAt) ?? new Date().toISOString(),
  }));

  // Calculate todo metrics
  const todoMetricsRow = todoCounts.at(0);
  const pendingTodos = Number(todoMetricsRow?.pending ?? 0);
  const overdueTodos = Number(todoMetricsRow?.overdue ?? 0);
  const guidelineStatus = determineGuidelineStatus(
    latestGuidelineJob ?? undefined,
    latestGuidelineRun ?? undefined,
  );

  return {
    patient: {
      id: patientId,
      name: profile?.preferredName ?? "",
      preferredName: profile?.preferredName ?? null,
    },
    metrics: {
      totalDocuments: total,
      pendingDocuments: pending,
      readyDocuments: ready,
      timelineEventsTracked: totalTimelineEvents,
      upcomingEvents: countUpcomingEvents(timeline),
      trackedBiomarkers: uniqueBiomarkers(biomarkers),
      assistantPromptsThisWeek: assistantTotals.prompts,
      selfReportsThisWeek,
      pendingTodos,
      overdueTodos,
    },
    recentDocuments,
    recentTimeline: timeline,
    biomarkerHighlights: biomarkers,
    selfReportHighlights: selfReports,
    todos,
    assistantSummary: {
      lastSessionAt: assistantSession
        ? toIsoString((assistantSession as AssistantSession).lastActiveAt)
        : null,
      activeSession: Boolean(assistantSession),
    },
    guidelineStatus,
  };
}

export async function getAssistantSummary(patientId: string) {
  const startOfWeek = calculateStartOfWeek();
  const [usageRows, session] = await Promise.all([
    db
      .select()
      .from(assistantUsageDaily)
      .where(
        and(
          eq(assistantUsageDaily.patientId, patientId),
          gte(assistantUsageDaily.usageDate, startOfWeek),
        ),
      ),
    db.query.assistantSessions.findFirst({
      where: and(
        eq(assistantSessions.patientId, patientId),
        eq(assistantSessions.status, "active"),
      ),
      orderBy: (entry, { desc: orderDesc }) => [orderDesc(entry.lastActiveAt)],
    }),
  ]);

  const totals = computeAssistantTotals(usageRows);

  return {
    active: Boolean(session),
    lastSessionAt: session
      ? toIsoString((session as AssistantSession).lastActiveAt)
      : null,
    promptsThisWeek: totals.prompts,
    responsesThisWeek: totals.responses,
  };
}

export async function getDocumentStatusSummary(patientId: string) {
  const rows = await db
    .select({
      status: documents.status,
      count: sql<number>`count(*)`,
    })
    .from(documents)
    .where(eq(documents.patientId, patientId))
    .groupBy(documents.status);

  const perStatus: Record<DocumentStatus, number> = {
    pending: 0,
    processing: 0,
    manual_review: 0,
    ready: 0,
    failed: 0,
    archived: 0,
  };

  let total = 0;
  for (const row of rows) {
    const key = row.status as DocumentStatus;
    const value = row.count ?? 0;
    perStatus[key] = value;
    total += value;
  }

  return { total, perStatus };
}
