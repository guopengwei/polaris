import { and, desc, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { documentAttachments } from "~/lib/database/schema";

export type DocumentAttachment = {
  id: string;
  documentId: string;
  patientId: string;
  uploadedBy: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  storageKey: string;
  description: string | null;
  createdAt: Date;
};

export async function getDocumentAttachments(
  documentId: string,
): Promise<DocumentAttachment[]> {
  const rows = await db
    .select()
    .from(documentAttachments)
    .where(eq(documentAttachments.documentId, documentId))
    .orderBy(desc(documentAttachments.createdAt));

  return rows.map((row) => ({
    id: row.id,
    documentId: row.documentId,
    patientId: row.patientId,
    uploadedBy: row.uploadedBy,
    fileName: row.fileName,
    fileSize: row.fileSize,
    mimeType: row.mimeType,
    storageKey: row.storageKey,
    description: row.description,
    createdAt: row.createdAt,
  }));
}

export async function createDocumentAttachment({
  documentId,
  patientId,
  uploadedBy,
  fileName,
  fileSize,
  mimeType,
  storageKey,
  description,
}: {
  documentId: string;
  patientId: string;
  uploadedBy: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  storageKey: string;
  description?: string;
}): Promise<DocumentAttachment> {
  const id = crypto.randomUUID();
  const now = new Date();

  await db.insert(documentAttachments).values({
    id,
    documentId,
    patientId,
    uploadedBy,
    fileName,
    fileSize,
    mimeType,
    storageKey,
    description: description ?? null,
    createdAt: now,
  });

  return {
    id,
    documentId,
    patientId,
    uploadedBy,
    fileName,
    fileSize,
    mimeType,
    storageKey,
    description: description ?? null,
    createdAt: now,
  };
}

export async function deleteDocumentAttachment({
  attachmentId,
  documentId,
  patientId,
}: {
  attachmentId: string;
  documentId: string;
  patientId: string;
}): Promise<void> {
  await db
    .delete(documentAttachments)
    .where(
      and(
        eq(documentAttachments.id, attachmentId),
        eq(documentAttachments.documentId, documentId),
        eq(documentAttachments.patientId, patientId),
      ),
    );
}
