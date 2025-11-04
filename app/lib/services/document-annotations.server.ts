import { and, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "~/lib/database/db.server";
import {
  documentAnnotations,
  documentAuditEntries,
  documents,
} from "~/lib/database/schema";

export type DocumentAnnotationRecord = {
  id: string;
  body: string;
  excerpt: string | null;
  authorId: string | null;
  createdAt: string;
  updatedAt: string;
};

const annotationSchema = z.object({
  body: z.string().trim().min(1, "Note cannot be empty").max(2000),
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
}: {
  patientId: string;
  documentId: string;
  authorId: string;
  body: string;
  excerpt?: string | null;
}): Promise<DocumentAnnotationRecord> {
  const parsed = annotationSchema.safeParse({ body, excerpt });
  if (!parsed.success) {
    throw new DocumentAnnotationError(
      parsed.error.issues.at(0)?.message ?? "Invalid annotation payload.",
      400,
    );
  }

  const document = await db.query.documents.findFirst({
    where: and(
      eq(documents.id, documentId),
      eq(documents.patientId, patientId),
    ),
  });

  if (!document) {
    throw new DocumentAnnotationError("Document not found.", 404);
  }

  const now = new Date();
  const annotationId = crypto.randomUUID();

  await db.transaction(async (tx) => {
    await tx.insert(documentAnnotations).values({
      id: annotationId,
      documentId,
      patientId,
      authorId,
      body: parsed.data.body,
      excerpt: parsed.data.excerpt,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(documentAuditEntries).values({
      id: crypto.randomUUID(),
      documentId,
      action: "annotation_added",
      actorId: authorId,
      notes: parsed.data.excerpt
        ? `Annotation added with excerpt: ${parsed.data.excerpt.slice(0, 80)}`
        : "Annotation added.",
      createdAt: now,
    });
  });

  return {
    id: annotationId,
    authorId,
    body: parsed.data.body,
    excerpt: parsed.data.excerpt,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  } satisfies DocumentAnnotationRecord;
}
