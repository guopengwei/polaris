import { getR2Binding, getRuntimeEnv } from "@workers/shared/bindings";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  clinicalReviewTasks,
  documentAuditEntries,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientResolutionCommands,
} from "~/lib/database/schema";
import { createChunkManifest, normaliseText } from "~/lib/documents/chunking";
import { extractionHold } from "~/lib/documents/extraction-disposition";
import { writeInsightTextArtifacts } from "~/lib/documents/insight-artifacts";
import {
  serializeExtractionMetadata,
  serializeInsightMetadata,
} from "~/lib/documents/metadata-contracts";
import {
  type DocumentReviewFacts,
  toConfirmedStructuredFacts,
} from "~/lib/documents/review-facts";
import { reviewNarrative } from "~/lib/documents/review-narrative";
import { createVersionedDocumentStatusUpdate } from "~/lib/documents/status-updates";
import {
  extractStructuredInsights,
  resolveStructuredDateFallback,
} from "~/lib/documents/structured-extraction";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";
import { createLogger } from "~/lib/observability/logger";
import { safeErrorDescriptor } from "~/lib/observability/redaction";
import {
  persistStructuredData,
  StructuredPersistenceError,
} from "~/lib/services/document-structured-data.server";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import {
  type ImpactedAnalysisRunSummary,
  listAnalysisRunsImpactedByInsights,
  summarizeImpactedAnalysisRuns,
} from "./analysis-lineage.server";
import {
  buildReviewPlan,
  type ReviewPlan,
} from "./document-review-plan.server";
import { loadDocumentReviewRows } from "./document-review-rows.server";
import {
  appendResolutionPhase,
  ResolutionSourceChangedError,
  reviewerAuthority,
} from "./patient-action-commands.server";
import { resolvePatientWorkspaceAccessForActor } from "./patient-workspace-access.server";

const logger = /* @__PURE__ */ createLogger("document-insights");

export class DocumentInsightError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message);
    this.name = "DocumentInsightError";
  }
}

type UpdateDocumentMarkdownOptions = {
  documentId: string;
  patientId: string;
  actorId: string;
  markdown: string;
  summary?: string;
  uiLanguage?: LanguageCode;
  facts?: DocumentReviewFacts;
  manualReviewId?: string;
  assistExtraction?: boolean;
};

export type UpdateDocumentMarkdownResult = {
  impactedAnalyses: ImpactedAnalysisRunSummary[];
  impactedAnalysisCount: number;
};

export async function updateDocumentMarkdown({
  documentId,
  patientId,
  actorId,
  markdown,
  summary,
  uiLanguage,
  facts,
  manualReviewId,
  assistExtraction = true,
}: UpdateDocumentMarkdownOptions) {
  const uiCopy = getMergedDictionary(uiLanguage ?? DEFAULT_LANGUAGE);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;
  const trimmedMarkdown = normaliseText(markdown);
  if (!trimmedMarkdown) {
    throw new DocumentInsightError(messages.markdownContentRequired, 422);
  }

  const document = await db.query.documents.findFirst({
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
    ),
  });

  if (!document) {
    throw new DocumentInsightError(messages.documentNotFound, 404);
  }

  const access = await resolvePatientWorkspaceAccessForActor(
    actorId,
    patientId,
  );
  const accepted = manualReviewId?.startsWith("manual:")
    ? await db.query.patientResolutionCommands.findFirst({
        where: and(
          eq(patientResolutionCommands.id, manualReviewId.slice(7)),
          eq(patientResolutionCommands.patientId, patientId),
          eq(patientResolutionCommands.actorId, actorId),
          eq(patientResolutionCommands.commandKind, "resolve"),
        ),
      })
    : undefined;
  const acceptedDecision = accepted
    ? (JSON.parse(accepted.decision) as {
        type: string;
        markdown?: string;
        facts?: unknown;
      })
    : null;
  const replay =
    accepted &&
    accepted.issueId === `document:${documentId}` &&
    acceptedDecision?.type === "document" &&
    acceptedDecision.markdown === markdown.trim() &&
    JSON.stringify(acceptedDecision.facts) === JSON.stringify(facts);
  const authority = replay
    ? (accepted.reviewerAuthority as ReturnType<typeof reviewerAuthority>)
    : reviewerAuthority(access);
  if (!access.capabilities["review.resolve"] && !replay)
    throw new DocumentInsightError("forbidden", 403);

  let insight = await db.query.documentInsights.findFirst({
    where: and(
      eq(documentInsights.documentId, documentId),
      eq(documentInsights.patientId, patientId),
    ),
    orderBy: facts
      ? [
          sql`(SELECT j.queued_at FROM document_processing_jobs j WHERE j.id = ${documentInsights.jobId}) DESC`,
          sql`(SELECT j.rowid FROM document_processing_jobs j WHERE j.id = ${documentInsights.jobId}) DESC`,
        ]
      : [
          desc(documentInsights.updatedAt),
          desc(documentInsights.createdAt),
          sql`rowid DESC`,
        ],
  });

  const alreadyApplied =
    document.lastResolutionCommandId === accepted?.id ||
    (insight &&
      manualReviewId &&
      insight.jobId === manualReviewId &&
      safeParseJson<Record<string, unknown>>(insight.insightMetadata)
        ?.resolutionCommandId === manualReviewId);
  const readyReceipt =
    replay && document.lastResolutionCommandId === accepted.id;
  if (
    replay &&
    (document.status === "archived" ||
      (document.statusVersion !== accepted.sourceRevision &&
        !(
          alreadyApplied &&
          document.status === "ready" &&
          document.statusVersion === accepted.sourceRevision + 1 &&
          readyReceipt
        )))
  )
    throw new ResolutionSourceChangedError("document_source_changed");
  if (
    replay &&
    facts &&
    !(manualReviewId && insight?.jobId === manualReviewId)
  ) {
    const { applyUnchangedDocumentReview } = await import(
      "./document-review-noop.server"
    );
    if (
      await applyUnchangedDocumentReview({
        command: accepted,
        document,
        markdown,
        facts,
      })
    )
      return { impactedAnalyses: [], impactedAnalysisCount: 0 };
  }
  const previousInsight = insight;
  const reviewPlan = facts
    ? replay
      ? (JSON.parse(accepted.evidenceReferences) as { reviewPlan?: ReviewPlan })
          .reviewPlan
      : buildReviewPlan(facts, {
          ...(await loadDocumentReviewRows(documentId, patientId, insight)),
          sourceJobId: insight?.jobId ?? null,
          documentDate: document.documentDate,
        })
    : undefined;
  if (
    reviewPlan &&
    insight?.jobId !== manualReviewId &&
    reviewPlan.sourceJobId !== (insight?.jobId ?? null)
  )
    throw new ResolutionSourceChangedError("document_source_changed");
  // Compatibility edits receive their own source revision just like guided
  // review. Never mutate the machine extraction consumed by an old report.
  manualReviewId ??= `edit:${crypto.randomUUID()}`;
  if (!replay) {
    const [claimed] = await db
      .update(documents)
      .set({
        status: "manual_review",
        updatedAt: new Date(),
        statusVersion: sql`${documents.statusVersion} + 1`,
      })
      .where(
        and(
          eq(documents.id, documentId),
          eq(documents.patientId, patientId),
          eq(documents.statusVersion, document.statusVersion),
          sql`${documents.status} <> 'archived'`,
        ),
      )
      .returning();
    if (!claimed)
      throw new ResolutionSourceChangedError("document_source_changed");
    document.statusVersion = claimed.statusVersion;
  }

  if (!insight || (manualReviewId && insight.jobId !== manualReviewId)) {
    const jobId = manualReviewId ?? `manual-review:${documentId}`;
    const now = new Date();
    await db
      .insert(documentProcessingJobs)
      .values({
        id: jobId,
        documentId,
        patientId,
        jobType: "manual_review",
        status: "needs_manual_review",
        queuedAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();
    await db
      .insert(documentInsights)
      .values({
        jobId,
        documentId,
        patientId,
        summary: facts
          ? "Pending structured review"
          : summary?.trim() || trimmedMarkdown.slice(0, 1000),
        insightMetadata: JSON.stringify({
          ...safeParseJson<Record<string, unknown>>(
            previousInsight?.insightMetadata,
          ),
          needsManualReview: true,
          pendingResolutionCommandId: manualReviewId,
          supersedesSourceJobId: previousInsight?.jobId,
          structuredReviewJobId: undefined,
          resolutionCommandId: undefined,
          clinicalVerification: undefined,
          summaryReview: undefined,
          reviewConfirmation: undefined,
        }),
        extractionMetadata: previousInsight?.extractionMetadata,
        clinicalImplications: null,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();
    insight = await db.query.documentInsights.findFirst({
      where: eq(documentInsights.jobId, jobId),
    });
    if (!insight)
      throw new DocumentInsightError(messages.documentNotProcessedYet, 409);
  }

  const previouslyApplied = safeParseJson<Record<string, unknown>>(
    insight.insightMetadata,
  );
  if (
    manualReviewId &&
    previouslyApplied?.resolutionCommandId === manualReviewId &&
    document.status === "ready"
  ) {
    await finalizeManualReview({
      documentId,
      patientId,
      actorId,
      jobId: insight.jobId,
      authority,
      correctedDate: reviewPlan?.structured.documentDate,
      skipStatusUpdate: !replay || Boolean(readyReceipt),
      expectedRevision: replay ? accepted.sourceRevision : undefined,
    });
    return { impactedAnalyses: [], impactedAnalysisCount: 0 };
  }
  const impactedAnalyses = summarizeImpactedAnalysisRuns(
    await listAnalysisRunsImpactedByInsights([
      previousInsight?.jobId ?? insight.jobId,
    ]),
  );

  const structured = facts
    ? (reviewPlan?.structured ?? toConfirmedStructuredFacts(facts))
    : assistExtraction
      ? await rebuildStructuredDataFromManualReview({
          documentId,
          patientId,
          jobId: insight.jobId,
          expectedDocumentRevision: document.statusVersion,
          markdown: trimmedMarkdown,
          documentTitle: document.title ?? null,
          language: document.language ?? "en",
          structuredDataUpdateFailedMessage:
            messages.structuredDataUpdateFailed,
        })
      : null;
  if (facts && structured)
    await persistStructuredData({
      db,
      documentId,
      patientId,
      jobId: insight.jobId,
      expectedDocumentRevision: document.statusVersion,
      structured,
      preserveTimeline: !reviewPlan && facts.timelineEvents === undefined,
      preserveLabResults: !reviewPlan && facts.labResults === undefined,
      retainLabIds: reviewPlan?.retainLabIds,
      retainEventIds: reviewPlan?.retainEventIds,
      replaceLabIds: reviewPlan?.replaceLabIds,
      replaceEventIds: reviewPlan?.replaceEventIds,
      reviewerAuthority: authority,
    });

  const now = new Date();
  // The structured writer has just recorded which earlier source jobs
  // remain accepted. Bind this exact revision to the publication CAS.
  const current = await db.query.documentInsights.findFirst({
    where: and(
      eq(documentInsights.jobId, insight.jobId),
      eq(documentInsights.patientId, patientId),
      eq(documentInsights.documentId, documentId),
    ),
    columns: { insightMetadata: true },
  });
  const existingMetadata =
    safeParseJson<Record<string, unknown>>(current?.insightMetadata) ?? {};
  if (
    !current ||
    (facts && existingMetadata.structuredReviewJobId !== insight.jobId)
  )
    throw new ResolutionSourceChangedError("document_source_changed");
  // The original ingestion artifacts and submitted command are audit
  // evidence. Never promote free-form OCR to a reviewed assertion.
  const publicationText =
    facts && structured
      ? reviewNarrative(
          structured.entities,
          await loadDocumentReviewRows(documentId, patientId, {
            ...insight,
            insightMetadata: current.insightMetadata,
          }),
        )
      : trimmedMarkdown;
  const chunkManifest = await createChunkManifest(documentId, publicationText);
  const tokenCount = chunkManifest.reduce(
    (total, chunk) => total + chunk.tokenEstimate,
    0,
  );

  const correctedDate = facts ? structured?.documentDate : null;
  const existingExtraction =
    safeParseJson<Record<string, unknown>>(insight.extractionMetadata) ?? {};

  const clinicalImplications = normalizeClinicalImplications(
    structured ? structured.clinicalImplications : insight.clinicalImplications,
  );
  const r2 = getR2Binding();
  const publicationId = crypto.randomUUID();
  const artifactReferences = await writeInsightTextArtifacts({
    r2,
    patientId,
    documentId,
    jobId: insight.jobId,
    revisionId: `review-${publicationId}`,
    markdown: publicationText,
    extractedText: publicationText,
  });
  const artifactMetadata = JSON.stringify({
    schemaVersion: 1,
    storage: "r2",
    writtenAt: now.toISOString(),
    source: "manual_review",
    publicationId,
  });

  const updatedMetadata: Record<string, unknown> = {
    ...existingMetadata,
    chunkManifest,
    chunkCount: chunkManifest.length,
    textual: true,
    manualOverride: true,
    resolutionCommandId: manualReviewId,
    pendingResolutionCommandId: manualReviewId,
    supersedesSourceJobId:
      previousInsight?.jobId !== insight.jobId
        ? previousInsight?.jobId
        : existingMetadata.supersedesSourceJobId,
    needsManualReview: true,
    ...(!structured
      ? { manualReviewReason: "structured_extraction_failed" }
      : {}),
  };
  // A reviewer role does not attest every source fact. A manual edit
  // can preserve untouched rows or include assisted extraction.
  delete updatedMetadata.clinicalVerification;
  delete updatedMetadata.summaryReview;
  if (clinicalImplications) {
    updatedMetadata.clinicalImplications = clinicalImplications;
  } else {
    delete updatedMetadata.clinicalImplications;
  }

  updatedMetadata.reviewConfirmation = {
    authority,
    actorId,
    confirmedAt: now.toISOString(),
    source: "record",
  };

  const updatedExtraction = {
    ...existingExtraction,
    reviewCandidates: undefined,
    ...(facts
      ? { dateValidation: structured?.dateReview, labOccurrences: undefined }
      : {}),
    ...(structured?.labOccurrences
      ? { labOccurrences: structured.labOccurrences }
      : {}),
    manualOverride: true,
    reviewerId: actorId,
    reviewedAt: now.toISOString(),
  };

  try {
    const published = await db
      .update(documentInsights)
      .set({
        markdown: null,
        extractedText: null,
        markdownStorageKey: artifactReferences.markdownStorageKey,
        extractedTextStorageKey: artifactReferences.extractedTextStorageKey,
        artifactMetadata,
        summary: facts
          ? publicationText.slice(0, 1000)
          : typeof summary === "string" && summary.trim()
            ? summary.trim()
            : structured
              ? [
                  ...structured.entities.diagnoses,
                  ...structured.entities.treatments,
                ].join("; ") || trimmedMarkdown.slice(0, 1000)
              : trimmedMarkdown.slice(0, 1000),
        tokenCount,
        insightMetadata: serializeInsightMetadata(updatedMetadata),
        extractionMetadata: serializeExtractionMetadata(updatedExtraction),
        extractionMethod: structured
          ? "manual_review"
          : insight.extractionMethod,
        clinicalImplications,
        reviewedAt: now,
        reviewedBy: actorId,
        updatedAt: now,
      })

      .where(
        and(
          eq(documentInsights.jobId, insight.jobId),
          eq(documentInsights.patientId, patientId),
          eq(documentInsights.documentId, documentId),
          sql`${documentInsights.artifactMetadata} IS ${insight.artifactMetadata}`,
          sql`${documentInsights.insightMetadata} IS ${current.insightMetadata}`,
          sql`${insight.jobId} = (SELECT j.id FROM document_processing_jobs j WHERE j.document_id = ${documentId} ORDER BY j.queued_at DESC, j.rowid DESC LIMIT 1)`,
          correctedDate
            ? sql`EXISTS (SELECT 1 FROM documents d WHERE d.id = ${documentId}
            AND d.document_date = ${correctedDate} AND d.document_date_source='manual'
            AND d.document_date_confidence='high')`
            : undefined,
          sql`EXISTS (SELECT 1 FROM documents d WHERE d.id = ${documentId}
            AND d.patient_id = ${patientId} AND d.status_version = ${document.statusVersion}
            AND d.status <> 'archived')`,
        ),
      )
      .returning({ jobId: documentInsights.jobId });
    if (published.length !== 1)
      throw new ResolutionSourceChangedError("document_source_changed");
  } catch (error) {
    // A lost acknowledgement can follow a successful commit. Only an exact
    // receipt can finish this review; delayed GC handles all other outcomes.
    const current = await db.query.documentInsights.findFirst({
      where: and(
        eq(documentInsights.jobId, insight.jobId),
        eq(documentInsights.patientId, patientId),
        eq(documentInsights.documentId, documentId),
      ),
      columns: {
        artifactMetadata: true,
        markdownStorageKey: true,
        extractedTextStorageKey: true,
      },
    });
    if (
      current?.artifactMetadata !== artifactMetadata ||
      current.markdownStorageKey !== artifactReferences.markdownStorageKey ||
      current.extractedTextStorageKey !==
        artifactReferences.extractedTextStorageKey
    )
      throw error;
  }

  if (!structured) {
    await db
      .update(documentProcessingJobs)
      .set({
        status: "needs_manual_review",
        currentStage: "structured_extraction",
        lastError: "structured_extraction_failed",
        updatedAt: now,
      })
      .where(eq(documentProcessingJobs.id, insight.jobId));
    await updatePatientContextSnapshot(db, patientId);
    throw new DocumentInsightError(messages.structuredDataUpdateFailed, 503);
  }
  await finalizeManualReview({
    documentId,
    patientId,
    actorId,
    jobId: insight.jobId,
    authority,
    expectedRevision: replay ? accepted.sourceRevision : document.statusVersion,
    resolutionCommand: Boolean(replay),
    correctedDate,
  });

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch {
    // Non-critical; snapshot will be rebuilt on next access
  }

  return {
    impactedAnalyses,
    impactedAnalysisCount: impactedAnalyses.length,
  } satisfies UpdateDocumentMarkdownResult;
}

function safeParseJson<T>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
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

async function rebuildStructuredDataFromManualReview({
  documentId,
  patientId,
  jobId,
  expectedDocumentRevision,
  markdown,
  documentTitle,
  language,
  structuredDataUpdateFailedMessage,
}: {
  documentId: string;
  patientId: string;
  jobId: string;
  expectedDocumentRevision: number;
  markdown: string;
  documentTitle: string | null;
  language: string;
  structuredDataUpdateFailedMessage: string;
}) {
  const apiKey = getRuntimeEnv().GEMINI_API_KEY;
  if (!apiKey) {
    logger.warn(
      "Skipping structured extraction during manual review (Gemini API key missing)",
      { documentId, jobId },
    );
    return null;
  }
  let structured: Awaited<ReturnType<typeof extractStructuredInsights>> | null =
    null;
  try {
    structured = await extractStructuredInsights({
      apiKey,
      documentTitle,
      documentText: markdown,
      language,
      fallbackDate: resolveStructuredDateFallback({
        documentTitle,
        uploadDate: null,
      }),
    });
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.warn("Manual review structured extraction failed", {
      documentId,
      jobId,
      failure: safeErrorDescriptor(failure),
    });
    structured = null;
  }

  if (!structured || extractionHold(structured)) return null;

  try {
    await persistStructuredData({
      db,
      documentId,
      patientId,
      jobId,
      expectedDocumentRevision,
      structured,
    });
  } catch (error) {
    if (error instanceof StructuredPersistenceError) {
      logger.error(
        "Failed to persist structured data after manual review",
        { documentId, jobId },
        error,
      );
      throw new DocumentInsightError(
        structuredDataUpdateFailedMessage,
        error.status ?? 500,
      );
    }
    throw error;
  }

  return structured;
}

async function finalizeManualReview({
  documentId,
  patientId,
  actorId,
  jobId,
  authority,
  skipStatusUpdate = false,
  expectedRevision,
  resolutionCommand = expectedRevision !== undefined,
  correctedDate,
}: {
  documentId: string;
  patientId: string;
  actorId: string;
  jobId: string;
  authority: ReturnType<typeof reviewerAuthority>;
  skipStatusUpdate?: boolean;
  expectedRevision?: number;
  resolutionCommand?: boolean;
  correctedDate?: string | null;
}) {
  const now = new Date();
  if (!skipStatusUpdate) {
    const [updated] = await db
      .update(documents)
      .set({
        ...createVersionedDocumentStatusUpdate("ready", now),
        ...(resolutionCommand
          ? { lastResolutionCommandId: jobId.slice("manual:".length) }
          : {}),
      })
      .where(
        and(
          eq(documents.id, documentId),
          eq(documents.patientId, patientId),
          correctedDate
            ? and(
                eq(documents.documentDate, correctedDate),
                eq(documents.documentDateSource, "manual"),
                eq(documents.documentDateConfidence, "high"),
              )
            : undefined,
          expectedRevision !== undefined
            ? eq(documents.statusVersion, expectedRevision)
            : undefined,
          sql`${documents.status} <> 'archived'`,
          sql`${jobId} = (SELECT j.id FROM document_processing_jobs j WHERE j.document_id = ${documentId} ORDER BY j.queued_at DESC, j.rowid DESC LIMIT 1)`,
        ),
      )
      .returning({ id: documents.id });
    if (!updated)
      throw new ResolutionSourceChangedError("document_source_changed");
  }
  if (resolutionCommand && expectedRevision !== undefined) {
    const commandId = jobId.slice("manual:".length);
    await appendResolutionPhase(commandId, "document_ready");
    const [updated] = await db
      .update(documentInsights)
      .set({
        insightMetadata: sql`json_set(${documentInsights.insightMetadata}, '$.needsManualReview', json('false'), '$.pendingResolutionCommandId', NULL)`,
      })
      .where(
        and(
          eq(documentInsights.jobId, jobId),
          sql`EXISTS (SELECT 1 FROM ${documents} d WHERE d.id = ${documentId} AND d.patient_id = ${patientId} AND d.status = 'ready' AND d.status_version = ${expectedRevision + 1} AND d.last_resolution_command_id = ${commandId})`,
        ),
      )
      .returning({ id: documentInsights.jobId });
    if (!updated)
      throw new ResolutionSourceChangedError("document_source_changed");
  }
  if (!resolutionCommand) {
    await db
      .update(documentInsights)
      .set({
        insightMetadata: sql`json_set(${documentInsights.insightMetadata}, '$.needsManualReview', json('false'), '$.pendingResolutionCommandId', NULL)`,
      })
      .where(eq(documentInsights.jobId, jobId));
  }
  const persistenceStatements = [
    db
      .update(documentProcessingJobs)
      .set({
        status: "completed",
        currentStage: "completed",
        completedAt: now,
        updatedAt: now,
        lastError: null,
      })
      .where(
        and(
          eq(documentProcessingJobs.id, jobId),
          inArray(documentProcessingJobs.status, [
            "queued",
            "processing",
            "needs_manual_review",
          ]),
        ),
      ),
    db
      .insert(documentAuditEntries)
      .values({
        id: jobId.startsWith("manual:")
          ? `manual-review:${jobId}`
          : crypto.randomUUID(),
        documentId,
        action: "manual_review_completed",
        actorId,
        notes: "Manual review completed and document marked ready.",
        createdAt: now,
      })
      .onConflictDoNothing(),
  ] as const;
  for (const statement of persistenceStatements) await statement;

  await db
    .update(clinicalReviewTasks)
    .set({
      status: "resolved",
      resolutionCode: "document_review_completed",
      reviewerAuthority: authority,
      assignedTo: actorId,
      resolvedAt: now,
      updatedAt: now,
      revision: sql`${clinicalReviewTasks.revision} + 1`,
    })
    .where(
      and(
        eq(clinicalReviewTasks.patientId, patientId),
        eq(clinicalReviewTasks.kind, "document_review"),
        inArray(clinicalReviewTasks.status, ["open", "claimed"]),
        sql`(${clinicalReviewTasks.sourceDocumentId} = ${documentId} OR EXISTS (SELECT 1 FROM json_each(${clinicalReviewTasks.evidenceReferences}) ref WHERE ref.value = ${documentId} OR CASE WHEN ref.type = 'object' THEN COALESCE(json_extract(ref.value, '$.documentId'), json_extract(ref.value, '$.sourceDocumentId')) END = ${documentId}))`,
      ),
    );
  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    logger.warn("Failed to refresh patient context after manual review", {
      documentId,
      patientId,
      failure: safeErrorDescriptor(failure),
    });
  }
}
