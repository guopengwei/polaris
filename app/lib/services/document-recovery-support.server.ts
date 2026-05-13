import { and, asc, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  documentRecoveryBatches,
  documentRecoveryPages,
} from "~/lib/database/schema";

export async function getRecoveryBatchForSupport({
  patientId,
  documentId,
}: {
  patientId: string;
  documentId: string;
}) {
  const batch = await db.query.documentRecoveryBatches.findFirst({
    where: and(
      eq(documentRecoveryBatches.patientId, patientId),
      eq(documentRecoveryBatches.recoveredDocumentId, documentId),
    ),
  });
  if (!batch) return null;

  const pages = await db
    .select()
    .from(documentRecoveryPages)
    .where(eq(documentRecoveryPages.batchId, batch.id))
    .orderBy(asc(documentRecoveryPages.pageNumber));

  return { batch, pages };
}
