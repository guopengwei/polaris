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
  user,
} from "~/lib/database/schema";
import { createChunkManifest, normaliseText } from "~/lib/documents/chunking";
import {
  deleteInsightTextArtifacts,
  deleteReplacedInsightTextArtifacts,
  writeInsightTextArtifacts,
} from "~/lib/documents/insight-artifacts";
import {
  serializeExtractionMetadata,
  serializeInsightMetadata,
} from "~/lib/documents/metadata-contracts";
import {
  type DocumentReviewFacts,
  toConfirmedStructuredFacts,
} from "~/lib/documents/review-facts";
import { createVersionedDocumentStatusUpdate } from "~/lib/documents/status-updates";
import {
  extractStructuredInsights,
  resolveStructuredDateFallback,
} from "~/lib/documents/structured-extraction";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";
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
import { reviewerAuthority } from "./patient-action-commands.server";
import { resolvePatientWorkspaceAccessForActor } from "./patient-workspace-access.server";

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
    orderBy: [
      desc(documentInsights.updatedAt),
      desc(documentInsights.createdAt),
      sql`rowid DESC`,
    ],
  });

  const previousInsight = insight;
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
        summary:
          summary?.trim() ||
          (facts
            ? [
                ...facts.diagnoses,
                ...facts.treatments,
                ...facts.medications,
              ].join("; ")
            : previousInsight?.summary) ||
          trimmedMarkdown.slice(0, 1000),
        insightMetadata: previousInsight?.insightMetadata,
        extractionMetadata: previousInsight?.extractionMetadata,
        clinicalImplications: previousInsight?.clinicalImplications,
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
      skipStatusUpdate: true,
    });
    return { impactedAnalyses: [], impactedAnalysisCount: 0 };
  }
  const impactedAnalyses = summarizeImpactedAnalysisRuns(
    await listAnalysisRunsImpactedByInsights([insight.jobId]),
  );

  const structured = facts
    ? toConfirmedStructuredFacts(facts)
    : assistExtraction
      ? await rebuildStructuredDataFromManualReview({
          documentId,
          patientId,
          jobId: insight.jobId,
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
      structured,
      preserveTimeline: facts.timelineEvents === undefined,
      preserveLabResults: facts.labResults === undefined,
      reviewerAuthority: authority,
    });

  const chunkManifest = await createChunkManifest(documentId, trimmedMarkdown);
  const tokenCount = chunkManifest.reduce(
    (total, chunk) => total + chunk.tokenEstimate,
    0,
  );

  const now = new Date();
  const existingMetadata =
    safeParseJson<Record<string, unknown>>(insight.insightMetadata) ?? {};
  const existingExtraction =
    safeParseJson<Record<string, unknown>>(insight.extractionMetadata) ?? {};

  const clinicalImplications = normalizeClinicalImplications(
    structured ? structured.clinicalImplications : insight.clinicalImplications,
  );
  const r2 = getR2Binding();
  const previousArtifactReferences = {
    markdownStorageKey: insight.markdownStorageKey,
    extractedTextStorageKey: insight.extractedTextStorageKey,
  };
  const artifactReferences = await writeInsightTextArtifacts({
    r2,
    patientId,
    documentId,
    jobId: insight.jobId,
    markdown: trimmedMarkdown,
    extractedText: trimmedMarkdown,
  });
  const artifactMetadata = JSON.stringify({
    schemaVersion: 1,
    storage: "r2",
    writtenAt: now.toISOString(),
    source: "manual_review",
  });

  const updatedMetadata: Record<string, unknown> = {
    ...existingMetadata,
    chunkManifest,
    chunkCount: chunkManifest.length,
    textual: true,
    manualOverride: true,
    resolutionCommandId: manualReviewId,
    supersedesSourceJobId:
      previousInsight?.jobId !== insight.jobId
        ? previousInsight?.jobId
        : existingMetadata.supersedesSourceJobId,
    needsManualReview: false,
  };
  const reviewer = await db.query.user.findFirst({
    where: eq(user.id, actorId),
    columns: { role: true, isProfessional: true },
  });
  if (
    reviewer?.isProfessional &&
    (reviewer.role === "caregiver_family_doctor" ||
      reviewer.role === "caregiver_oncologist")
  ) {
    updatedMetadata.clinicalVerification = {
      status: "clinician_verified",
      scope: "source_fact_by_fact",
      version: 1,
      verifiedAt: now.toISOString(),
      reviewerId: actorId,
    };
  } else {
    delete updatedMetadata.clinicalVerification;
  }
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
    manualOverride: true,
    reviewerId: actorId,
    reviewedAt: now.toISOString(),
  };

  try {
    await db
      .update(documentInsights)
      .set({
        markdown: null,
        extractedText: null,
        markdownStorageKey: artifactReferences.markdownStorageKey,
        extractedTextStorageKey: artifactReferences.extractedTextStorageKey,
        artifactMetadata,
        summary:
          typeof summary === "string" && summary.trim()
            ? summary.trim()
            : insight.summary,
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
      .where(eq(documentInsights.jobId, insight.jobId));
  } catch (error) {
    await deleteInsightTextArtifacts({
      r2,
      references: artifactReferences,
    }).catch(() => undefined);
    throw error;
  }

  await deleteReplacedInsightTextArtifacts({
    r2,
    previous: previousArtifactReferences,
    next: artifactReferences,
  }).catch((error) => {
    console.warn("Failed to delete replaced manual review artifacts", {
      documentId,
      jobId: insight.jobId,
      error: error instanceof Error ? error.message : String(error),
    });
  });

  await finalizeManualReview({
    documentId,
    patientId,
    actorId,
    jobId: insight.jobId,
    authority,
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
  markdown,
  documentTitle,
  language,
  structuredDataUpdateFailedMessage,
}: {
  documentId: string;
  patientId: string;
  jobId: string;
  markdown: string;
  documentTitle: string | null;
  language: string;
  structuredDataUpdateFailedMessage: string;
}) {
  const apiKey = getRuntimeEnv().GEMINI_API_KEY;
  if (!apiKey) {
    console.warn(
      "Skipping structured extraction during manual review (Gemini API key missing)",
      {
        documentId,
        jobId,
      },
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
    console.warn("Manual review structured extraction failed", {
      documentId,
      jobId,
      error: failure.message,
    });
    structured = null;
  }

  if (!structured) {
    return null;
  }

  try {
    await persistStructuredData({
      db,
      documentId,
      patientId,
      jobId,
      structured,
    });
  } catch (error) {
    if (error instanceof StructuredPersistenceError) {
      console.error("Failed to persist structured data after manual review", {
        documentId,
        jobId,
        error: error.message,
      });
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
}: {
  documentId: string;
  patientId: string;
  actorId: string;
  jobId: string;
  authority: ReturnType<typeof reviewerAuthority>;
  skipStatusUpdate?: boolean;
}) {
  const now = new Date();
  const persistenceStatements = [
    ...(skipStatusUpdate
      ? []
      : [
          db
            .update(documents)
            .set(createVersionedDocumentStatusUpdate("ready", now))
            .where(
              and(
                eq(documents.id, documentId),
                eq(documents.patientId, patientId),
              ),
            ),
        ]),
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
    console.warn("Failed to refresh patient context after manual review", {
      documentId,
      patientId,
      error: failure.message,
    });
  }
}
