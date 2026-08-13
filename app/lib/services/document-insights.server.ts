import { getR2Binding } from "@workers/shared/bindings";
import { and, desc, eq } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  biomarkerResults,
  documentAuditEntries,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  timelineEvents,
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
import { createVersionedDocumentStatusUpdate } from "~/lib/documents/status-updates";
import {
  extractStructuredInsights,
  resolveStructuredDateFallback,
} from "~/lib/documents/structured-extraction";
import { env } from "~/lib/env.server";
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

  const insight = await db.query.documentInsights.findFirst({
    where: and(
      eq(documentInsights.documentId, documentId),
      eq(documentInsights.patientId, patientId),
    ),
    orderBy: [
      desc(documentInsights.updatedAt),
      desc(documentInsights.createdAt),
      desc(documentInsights.jobId),
    ],
  });

  if (!insight) {
    throw new DocumentInsightError(messages.documentNotProcessedYet, 409);
  }

  const impactedAnalyses = summarizeImpactedAnalysisRuns(
    await listAnalysisRunsImpactedByInsights([insight.jobId]),
  );

  const structured = await rebuildStructuredDataFromManualReview({
    documentId,
    patientId,
    jobId: insight.jobId,
    markdown: trimmedMarkdown,
    documentTitle: document.title ?? null,
    language: document.language ?? "en",
    structuredDataUpdateFailedMessage: messages.structuredDataUpdateFailed,
  });

  // If we couldn't rebuild structured data (e.g., Gemini unavailable), clear any
  // previously persisted structured rows to avoid stale timeline/biomarker data.
  if (!structured) {
    await clearStructuredData(documentId);
  }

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
    structured?.clinicalImplications,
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
  const apiKey = env.GEMINI_API_KEY;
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
}: {
  documentId: string;
  patientId: string;
  actorId: string;
  jobId: string;
}) {
  const now = new Date();
  // Use batch instead of transaction (Cloudflare basic plan doesn't support transactions)
  await db.batch([
    db
      .update(documents)
      .set(createVersionedDocumentStatusUpdate("ready", now))
      .where(
        and(eq(documents.id, documentId), eq(documents.patientId, patientId)),
      ),
    db
      .update(documentProcessingJobs)
      .set({
        status: "completed",
        currentStage: "completed",
        completedAt: now,
        updatedAt: now,
        lastError: null,
      })
      .where(eq(documentProcessingJobs.id, jobId)),
    db.insert(documentAuditEntries).values({
      id: crypto.randomUUID(),
      documentId,
      action: "manual_review_completed",
      actorId,
      notes: "Manual review completed and document marked ready.",
      createdAt: now,
    }),
  ] as const);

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

async function clearStructuredData(documentId: string) {
  await db
    .delete(timelineEvents)
    .where(eq(timelineEvents.documentId, documentId));
  await db
    .delete(biomarkerResults)
    .where(eq(biomarkerResults.documentId, documentId));
  await db
    .delete(documentEntities)
    .where(eq(documentEntities.documentId, documentId));
}
