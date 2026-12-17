import { and, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { documentUploadAttempts } from "~/lib/database/schema";
import { computeSha256Hex } from "~/lib/documents/chunking";

export async function readUploadReceipt({
  idempotencyKey,
  patientId,
  actorId,
  billingUserId,
  checksum,
  fileType,
  resolvedSourceType,
  uploadLinkId,
  title,
  documentType,
  resolvedLanguage,
}: {
  idempotencyKey?: string | null;
  patientId: string;
  actorId: string | null;
  billingUserId?: string;
  checksum: string;
  fileType: string;
  resolvedSourceType: string;
  uploadLinkId: unknown;
  title?: string | null;
  documentType?: string | null;
  resolvedLanguage: string;
}) {
  const resolvedIdempotencyKey = resolveUploadIdempotencyKey({
    idempotencyKey,
    patientId,
    checksum,
  });
  const existingAttempt = await findUploadAttempt(
    patientId,
    resolvedIdempotencyKey,
  );
  // The commitment survives failed attempts (including cleanup that clears
  // checksum). Retry filenames, trace IDs and submission timestamps can vary.
  const commitment = await computeSha256Hex(
    new TextEncoder().encode(
      JSON.stringify([
        patientId,
        actorId,
        billingUserId ?? patientId,
        resolvedIdempotencyKey,
        checksum,
        fileType,
        resolvedSourceType,
        uploadLinkId ?? null,
        title?.trim() || null,
        documentType?.trim() || null,
        resolvedLanguage,
      ]),
    ),
  );
  const requestId = `upload-v2:${commitment}`;
  const attemptId = existingAttempt?.id ?? requestId;
  const conflict = Boolean(
    existingAttempt &&
      (existingAttempt.actorId !== actorId ||
        (existingAttempt.billingUserId ?? patientId) !==
          (billingUserId ?? patientId) ||
        (existingAttempt.id.startsWith("upload-v2:")
          ? existingAttempt.id !== requestId
          : existingAttempt.checksum !== checksum || actorId === null) ||
        (existingAttempt.checksum !== null &&
          existingAttempt.checksum !== checksum)),
  );
  return { attemptId, existingAttempt, resolvedIdempotencyKey, conflict };
}
function resolveUploadIdempotencyKey({
  idempotencyKey,
  patientId,
  checksum,
}: {
  idempotencyKey?: string | null;
  patientId: string;
  checksum: string;
}) {
  const explicitKey = idempotencyKey?.trim() || null;
  return explicitKey ?? `checksum:${patientId}:${checksum}`;
}

async function findUploadAttempt(patientId: string, idempotencyKey: string) {
  return db.query.documentUploadAttempts.findFirst({
    where: and(
      eq(documentUploadAttempts.patientId, patientId),
      eq(documentUploadAttempts.idempotencyKey, idempotencyKey),
    ),
  });
}
