import { and, eq } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { documentInsights, documents } from "~/lib/database/schema";
import { createChunkManifest, normaliseText } from "~/lib/documents/chunking";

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
};

export async function updateDocumentMarkdown({
  documentId,
  patientId,
  actorId,
  markdown,
  summary,
}: UpdateDocumentMarkdownOptions) {
  const trimmedMarkdown = normaliseText(markdown);
  if (!trimmedMarkdown) {
    throw new DocumentInsightError("Markdown content cannot be empty.", 422);
  }

  const document = await db.query.documents.findFirst({
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
    ),
  });

  if (!document) {
    throw new DocumentInsightError("Document not found.", 404);
  }

  const insight = await db.query.documentInsights.findFirst({
    where: eq(documentInsights.documentId, documentId),
  });

  if (!insight) {
    throw new DocumentInsightError(
      "Document has not been processed yet. Please retry later.",
      409,
    );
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

  const updatedMetadata = {
    ...existingMetadata,
    chunkManifest,
    chunkCount: chunkManifest.length,
    textual: true,
    manualOverride: true,
  };

  const updatedExtraction = {
    ...existingExtraction,
    manualOverride: true,
    reviewerId: actorId,
    reviewedAt: now.toISOString(),
  };

  await db
    .update(documentInsights)
    .set({
      markdown: trimmedMarkdown,
      extractedText: trimmedMarkdown,
      summary:
        typeof summary === "string" && summary.trim()
          ? summary.trim()
          : insight.summary,
      tokenCount,
      insightMetadata: JSON.stringify(updatedMetadata),
      extractionMetadata: JSON.stringify(updatedExtraction),
      extractionMethod: "manual_review",
      reviewedAt: now,
      reviewedBy: actorId,
      updatedAt: now,
    })
    .where(eq(documentInsights.jobId, insight.jobId));
}

function safeParseJson<T>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}
