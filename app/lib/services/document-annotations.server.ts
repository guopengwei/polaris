import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "~/lib/database/db.server";
import {
  documentAnnotations,
  documentAuditEntries,
  documents,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";

export type DocumentAnnotationRecord = {
  id: string;
  body: string;
  excerpt: string | null;
  authorId: string | null;
  createdAt: string;
  updatedAt: string;
};

const annotationSchema = z.object({
  body: z.string().trim().min(1).max(2000),
  excerpt: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .transform((value) => (value?.length ? value : null)),
});

export class DocumentAnnotationError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 400,
  ) {
    super(message);
    this.name = "DocumentAnnotationError";
  }
}

export async function createDocumentAnnotation({
  patientId,
  documentId,
  authorId,
  body,
  excerpt,
  uiLanguage,
}: {
  patientId: string;
  documentId: string;
  authorId: string;
  body: string;
  excerpt?: string | null;
  uiLanguage?: LanguageCode;
}): Promise<DocumentAnnotationRecord> {
  const uiCopy = getMergedDictionary(uiLanguage ?? DEFAULT_LANGUAGE);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;
  const parsed = annotationSchema.safeParse({ body, excerpt });
  if (!parsed.success) {
    const issue = parsed.error.issues.at(0);
    const issueKey = issue?.path.at(0);
    if (issueKey === "body" && issue?.code === "too_small") {
      throw new DocumentAnnotationError(messages.noteRequired, 400);
    }
    throw new DocumentAnnotationError(messages.invalidAnnotationPayload, 400);
  }

  const document = await db.query.documents.findFirst({
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
    ),
  });

  if (!document) {
    throw new DocumentAnnotationError(messages.documentNotFound, 404);
  }

  const now = new Date();
  const annotationId = crypto.randomUUID();

  // Use batch instead of transaction (Cloudflare basic plan doesn't support transactions)
  await db.batch([
    db.insert(documentAnnotations).values({
      id: annotationId,
      documentId,
      patientId,
      authorId,
      body: parsed.data.body,
      excerpt: parsed.data.excerpt,
      createdAt: now,
      updatedAt: now,
    }),
    db.insert(documentAuditEntries).values({
      id: crypto.randomUUID(),
      documentId,
      action: "annotation_added",
      actorId: authorId,
      notes: parsed.data.excerpt
        ? `Annotation added with excerpt: ${parsed.data.excerpt.slice(0, 80)}`
        : "Annotation added.",
      createdAt: now,
    }),
  ] as const);

  return {
    id: annotationId,
    authorId,
    body: parsed.data.body,
    excerpt: parsed.data.excerpt,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  } satisfies DocumentAnnotationRecord;
}
