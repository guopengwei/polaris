import { and, eq } from "drizzle-orm";
import { CREDITS_PER_DOCUMENT_UPLOAD } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import {
  documentUploadAttempts,
  jobPaymentRecords,
} from "~/lib/database/schema";
import { processJobPayment } from "./payment-gate.server";

/** An upload receipt can commit immediately before the request that pays for it stops. */
export async function resumeDocumentUploadPayment(
  attempt: typeof documentUploadAttempts.$inferSelect,
  replay: {
    actorId: string | null;
    payerId: string;
    role: string;
    checksum: string;
  },
) {
  const payer = attempt.billingUserId ?? attempt.patientId;
  if (
    !attempt.jobId ||
    !attempt.storageKey ||
    attempt.status !== "binary_stored" ||
    attempt.paymentRecordId ||
    attempt.checksum !== replay.checksum ||
    attempt.actorId !== replay.actorId ||
    payer !== replay.payerId
  )
    return null;

  const previous = await db.query.jobPaymentRecords.findFirst({
    columns: { paymentStatus: true },
    where: and(
      eq(jobPaymentRecords.jobId, attempt.jobId),
      eq(jobPaymentRecords.serviceType, "document_ingestion"),
    ),
  });
  if (
    previous &&
    !["reserving", "reservation_failed"].includes(previous.paymentStatus)
  )
    return null;
  const authorization = await processJobPayment(
    payer,
    replay.role,
    attempt.jobId,
    "document_ingestion",
    CREDITS_PER_DOCUMENT_UPLOAD,
  );
  if (authorization.canProceed) {
    await db
      .update(documentUploadAttempts)
      .set({
        paymentRecordId: authorization.paymentRecordId,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(documentUploadAttempts.id, attempt.id),
          eq(documentUploadAttempts.jobId, attempt.jobId),
        ),
      );
  }
  return authorization;
}
