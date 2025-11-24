import { and, desc, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { taskAttachments } from "~/lib/database/schema";

export type TaskAttachment = {
  id: string;
  taskId: string;
  patientId: string;
  uploadedBy: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  storageKey: string;
  description: string | null;
  createdAt: Date;
};

export async function getTaskAttachments(
  taskId: string,
): Promise<TaskAttachment[]> {
  const rows = await db
    .select()
    .from(taskAttachments)
    .where(eq(taskAttachments.taskId, taskId))
    .orderBy(desc(taskAttachments.createdAt));

  return rows.map((row) => ({
    id: row.id,
    taskId: row.taskId,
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

export async function createTaskAttachment({
  taskId,
  patientId,
  uploadedBy,
  fileName,
  fileSize,
  mimeType,
  storageKey,
  description,
}: {
  taskId: string;
  patientId: string;
  uploadedBy: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  storageKey: string;
  description?: string;
}): Promise<TaskAttachment> {
  const id = crypto.randomUUID();
  const now = new Date();

  await db.insert(taskAttachments).values({
    id,
    taskId,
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
    taskId,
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

export async function deleteTaskAttachment({
  attachmentId,
  taskId,
  patientId,
}: {
  attachmentId: string;
  taskId: string;
  patientId: string;
}): Promise<void> {
  await db
    .delete(taskAttachments)
    .where(
      and(
        eq(taskAttachments.id, attachmentId),
        eq(taskAttachments.taskId, taskId),
        eq(taskAttachments.patientId, patientId),
      ),
    );
}
