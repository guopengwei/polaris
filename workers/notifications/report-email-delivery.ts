import { getR2Binding } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import {
  EmailSubmissionUnconfirmedError,
  sendEmailMessage,
} from "@workers/shared/email";
import {
  assertReportEmailQueueMessage,
  type ReportEmailQueueMessage,
} from "@workers/shared/queues";
import { and, eq, isNull, lte, or, sql } from "drizzle-orm";
import {
  emailNotifications,
  integrationDeadLetters,
} from "~/lib/database/schema";
import { isLanguageCode } from "~/lib/i18n/config";
import type { Logger } from "~/lib/observability/logger";
import { currentEducationPdf } from "~/lib/pro-reports/artifacts";
import {
  beginEmailSubmission,
  reconcileAcceptedEmails,
  recordEmailReceipt,
} from "~/lib/services/email-delivery-receipts.server";
import {
  buildReportEmailHtml,
  buildReportEmailSubject,
  buildReportEmailText,
} from "~/lib/services/report-email.server";
import type { NotificationWorkerEnv } from "./index";
import {
  currentReportAuthority,
  type ReportAuthority,
  reportRevision,
  reportSubmissionFence,
} from "./report-delivery-authority";

const MAX_REPORT_EMAIL_ATTEMPTS = 5;
const REPORT_EMAIL_LEASE_MS = 10 * 60_000;
const NOTIFICATION_DEAD_LETTER_QUEUE = "polaris-notifications";
function toDate(value: number) {
  return new Date(value);
}
function normalizeEmailAddress(value: string) {
  return value.trim().toLowerCase();
}
function buildReportEmailDeliveryKey(message: ReportEmailQueueMessage) {
  return `report-email:${message.traceId}`;
}
export class NotificationQueueError extends Error {
  constructor(
    message: string,
    readonly retryable = true,
    readonly delaySeconds = 60,
  ) {
    super(message);
    this.name = "NotificationQueueError";
  }
}

function computeLeaseRetryDelay(
  leaseExpiresAt: Date,
  now = Date.now(),
): number {
  const remainingMs = leaseExpiresAt.getTime() - now;
  if (remainingMs <= 0) {
    return 5;
  }
  return Math.max(5, Math.min(300, Math.ceil(remainingMs / 1000)));
}

export function normalizeNotificationError(
  error: unknown,
): NotificationQueueError {
  if (error instanceof NotificationQueueError) {
    return error;
  }

  const failure = error instanceof Error ? error : new Error(String(error));
  if (failure.message === "EMAIL binding is not configured") {
    return new NotificationQueueError(failure.message, false, 0);
  }

  return new NotificationQueueError(failure.message, true, 60);
}

async function recordNotificationDeadLetter(
  env: NotificationWorkerEnv,
  payload: ReportEmailQueueMessage,
  error: Error,
  attempts: number,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  await db.insert(integrationDeadLetters).values({
    id: crypto.randomUUID(),
    queueName: NOTIFICATION_DEAD_LETTER_QUEUE,
    payload: JSON.stringify({ traceId: payload.traceId, type: payload.type }),
    lastError: error.message,
    attempts,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });
}

export async function processReportEmailDelivery(
  env: NotificationWorkerEnv,
  message: ReportEmailQueueMessage,
  logger: Logger,
  _deliveryAttempts: number,
) {
  const db = getWorkerDb(env);
  const deliveryKey = buildReportEmailDeliveryKey(message);
  const language = isLanguageCode(message.language)
    ? message.language
    : undefined;
  const subject = buildReportEmailSubject(message.reportType, language);
  const now = new Date();

  // The queue can only wake a surviving outbox row. Never recreate authority from it.

  const leaseToken = crypto.randomUUID();
  const leaseExpiresAt = new Date(now.getTime() + REPORT_EMAIL_LEASE_MS);
  const claimedNotification = await db
    .update(emailNotifications)
    .set({
      status: "processing",
      retryCount: sql`${emailNotifications.retryCount} + 1`,
      leaseToken,
      leaseExpiresAt,
      lastError: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(emailNotifications.id, deliveryKey),
        eq(emailNotifications.template, "report_email"),
        eq(emailNotifications.idempotencyKey, deliveryKey),
        or(
          isNull(emailNotifications.scheduledAt),
          lte(emailNotifications.scheduledAt, now),
        ),
        or(
          eq(emailNotifications.status, "pending"),
          and(
            eq(emailNotifications.status, "processing"),
            or(
              isNull(emailNotifications.leaseExpiresAt),
              lte(emailNotifications.leaseExpiresAt, now),
            ),
          ),
        ),
      ),
    )
    .returning({
      id: emailNotifications.id,
      attempts: emailNotifications.retryCount,
      data: emailNotifications.data,
      to: emailNotifications.to,
    });

  if (claimedNotification.length === 0) {
    const [existingNotification] = await db
      .select({
        status: emailNotifications.status,
        leaseExpiresAt: emailNotifications.leaseExpiresAt,
      })
      .from(emailNotifications)
      .where(eq(emailNotifications.id, deliveryKey))
      .limit(1);

    if (
      !existingNotification ||
      existingNotification.status === "cancelled" ||
      existingNotification.status === "pending"
    )
      return;
    if (existingNotification.status === "sent") {
      logger.info("Skipping duplicate report email delivery", {
        deliveryKey,
        reportType: message.reportType,
        reportId: message.reportId,
      });
      return;
    }

    if (existingNotification?.status === "submitting") {
      await reconcileAcceptedEmails(db, deliveryKey);
      return;
    }

    if (existingNotification?.status === "failed") {
      logger.warn("Skipping report email delivery after terminal failure", {
        deliveryKey,
        reportType: message.reportType,
        reportId: message.reportId,
      });
      return;
    }

    if (
      existingNotification?.status === "processing" &&
      existingNotification.leaseExpiresAt &&
      existingNotification.leaseExpiresAt.getTime() > now.getTime()
    ) {
      throw new NotificationQueueError(
        "Report email delivery is already in progress",
        true,
        computeLeaseRetryDelay(existingNotification.leaseExpiresAt),
      );
    }

    throw new NotificationQueueError(
      "Report email delivery could not be claimed",
      true,
      30,
    );
  }

  const attempts =
    claimedNotification[0]?.attempts ?? MAX_REPORT_EMAIL_ATTEMPTS + 1;
  const owned = and(
    eq(emailNotifications.id, deliveryKey),
    eq(emailNotifications.leaseToken, leaseToken),
  );
  let accepted = false;
  try {
    if (attempts > MAX_REPORT_EMAIL_ATTEMPTS)
      throw new NotificationQueueError(
        "Report email retry budget exhausted",
        false,
        0,
      );
    const receipt = claimedNotification[0];
    const cancel = async () => {
      await db
        .update(emailNotifications)
        .set({
          status: "cancelled",
          leaseToken: null,
          leaseExpiresAt: null,
          lastError: "report_authority_changed",
          updatedAt: new Date(),
        })
        .where(and(owned, eq(emailNotifications.status, "processing")));
    };
    const data = receipt?.data ? JSON.parse(receipt.data) : null;
    if (
      !receipt?.data ||
      !data?.revision ||
      !data.objectIdentity ||
      receipt.to !== normalizeEmailAddress(message.to) ||
      data.recipient !== receipt.to ||
      data.reportType !== message.reportType ||
      data.reportId !== message.reportId ||
      data.requestedBy !== message.requestedBy ||
      data.patientId !== message.patientId ||
      data.traceId !== message.traceId ||
      data.queuedAt !== message.queuedAt ||
      data.pdfR2Key !== message.pdfR2Key ||
      data.language !== message.language ||
      data.fileName !== message.fileName
    )
      return cancel();
    const pdfObject = await getR2Binding(env).get(message.pdfR2Key);
    if (!pdfObject) {
      throw new Error("PDF object not found");
    }

    if (data.objectIdentity !== objectIdentity(pdfObject)) return cancel();
    const pdfBytes = await pdfObject.arrayBuffer();
    const html = buildReportEmailHtml({
      reportType: message.reportType,
      reportId: message.reportId,
      language,
    });
    const text = buildReportEmailText({
      reportType: message.reportType,
      reportId: message.reportId,
      language,
    });
    const filename =
      message.fileName ?? `${message.reportType}-${message.reportId}.pdf`;

    const current = await currentReportAuthority(env, message);
    if (!current || data.revision !== reportRevision(current)) return cancel();
    if (
      !(await beginEmailSubmission(
        db,
        deliveryKey,
        leaseToken,
        new Date(),
        sql`
      ${emailNotifications.template}='report_email' AND ${emailNotifications.to}=${receipt.to}
      AND ${emailNotifications.data}=${receipt.data}
      AND ${reportSubmissionFence(current)}`,
      ))
    )
      return cancel();
    const providerMessageId = await sendEmailMessage(env, {
      to: receipt.to,
      subject,
      html,
      text,
      attachments: [
        {
          filename,
          content: pdfBytes,
          type: "application/pdf",
          disposition: "attachment",
        },
      ],
    });

    accepted = true;
    await recordEmailReceipt(
      db,
      deliveryKey,
      leaseToken,
      providerMessageId,
      new Date(),
    );
    logger.info("Sent report email with PDF attachment", {
      deliveryKey,
      reportType: message.reportType,
      reportId: message.reportId,
      providerMessageId,
    });
  } catch (error) {
    if (accepted || error instanceof EmailSubmissionUnconfirmedError) {
      logger.warn("Report email submission requires receipt reconciliation", {
        deliveryKey,
      });
      return;
    }
    const failure = normalizeNotificationError(error);
    const failedAt = new Date();
    if (failure.retryable && attempts < MAX_REPORT_EMAIL_ATTEMPTS) {
      await db
        .update(emailNotifications)
        .set({
          status: "pending",
          scheduledAt: new Date(
            failedAt.getTime() + failure.delaySeconds * 1000,
          ),
          retryCount: attempts,
          leaseExpiresAt: null,
          lastError: failure.message,
          updatedAt: failedAt,
        })
        .where(owned);

      throw failure;
    }

    await db
      .update(emailNotifications)
      .set({
        status: "failed",
        retryCount: attempts,
        leaseExpiresAt: null,
        lastError: failure.message,
        updatedAt: failedAt,
      })
      .where(owned);

    await recordNotificationDeadLetter(env, message, failure, attempts);
    throw new NotificationQueueError(failure.message, false, 0);
  }
}

export async function recoverReportEmails(
  env: NotificationWorkerEnv,
  logger: Logger,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  await reconcileAcceptedEmails(db);
  const rows = await db
    .select()
    .from(emailNotifications)
    .where(
      and(
        eq(emailNotifications.template, "report_email"),
        or(
          isNull(emailNotifications.scheduledAt),
          lte(emailNotifications.scheduledAt, now),
        ),
        or(
          eq(emailNotifications.status, "pending"),
          and(
            eq(emailNotifications.status, "processing"),
            or(
              isNull(emailNotifications.leaseExpiresAt),
              lte(emailNotifications.leaseExpiresAt, now),
            ),
          ),
        ),
      ),
    )
    .orderBy(emailNotifications.updatedAt)
    .limit(20);
  for (const row of rows) {
    let message: ReportEmailQueueMessage;
    try {
      const payload = JSON.parse(row.data ?? "{}");
      message = assertReportEmailQueueMessage({
        ...payload,
        fileName: payload.fileName ?? undefined,
        version: 1,
        type: "report_email",
        to: row.to,
      });
      if (buildReportEmailDeliveryKey(message) !== row.id) {
        throw new Error("Report email identity mismatch");
      }
    } catch {
      // Invalid legacy rows must not monopolize every bounded recovery page.
      // Keep their payload for operator repair; never adopt another claim.
      await db
        .update(emailNotifications)
        .set({
          status: "failed",
          lastError: "invalid_report_email_payload",
          leaseExpiresAt: null,
          updatedAt: now,
        })
        .where(
          and(
            eq(emailNotifications.id, row.id),
            eq(emailNotifications.status, row.status),
            eq(emailNotifications.retryCount, row.retryCount),
            row.leaseToken === null
              ? isNull(emailNotifications.leaseToken)
              : eq(emailNotifications.leaseToken, row.leaseToken),
          ),
        );
      logger.warn("Invalid report email requires repair", {
        notificationId: row.id,
      });
      continue;
    }
    try {
      await processReportEmailDelivery(env, message, logger, 0);
    } catch (error) {
      logger.warn("Report email recovery deferred", {
        notificationId: row.id,
        error: error instanceof Error ? error.message : "invalid_notification",
      });
    }
  }
}

function objectIdentity(object: R2Object) {
  return JSON.stringify([object.key, object.version, object.etag, object.size]);
}

export async function persistReportEmailDelivery(
  env: Env,
  message: ReportEmailQueueMessage,
  approved?: ReportAuthority,
) {
  const authority = approved ?? (await currentReportAuthority(env, message));
  if (!authority) return false;
  const object = await getR2Binding(env).head(message.pdfR2Key);
  if (
    !object?.etag ||
    (message.reportType === "patient-education" &&
      !currentEducationPdf(
        object.customMetadata,
        authority.record.educationSourceRef ?? null,
      ))
  )
    return false;
  const db = getWorkerDb(env);
  const deliveryKey = buildReportEmailDeliveryKey(message);
  const language = isLanguageCode(message.language)
    ? message.language
    : undefined;
  const subject = buildReportEmailSubject(message.reportType, language);
  const now = new Date();
  const inserted = await db
    .insert(emailNotifications)
    .values({
      id: deliveryKey,
      to: normalizeEmailAddress(message.to),
      subject,
      template: "report_email",
      data: JSON.stringify({
        revision: reportRevision(authority),
        recipient: normalizeEmailAddress(message.to),
        objectIdentity: objectIdentity(object),
        language: message.language,
        reportType: message.reportType,
        reportId: message.reportId,
        patientId: message.patientId,
        pdfR2Key: message.pdfR2Key,
        requestedBy: message.requestedBy,
        fileName: message.fileName,
        traceId: message.traceId,
        queuedAt: message.queuedAt,
      }),
      priority: "normal",
      scheduledAt: toDate(message.queuedAt) ?? now,
      status: "pending",
      retryCount: 0,
      idempotencyKey: deliveryKey,
      leaseExpiresAt: null,
      lastError: null,
      providerMessageId: null,
      createdAt: now,
      updatedAt: now,
      sentAt: null,
    })
    .onConflictDoNothing()
    .returning({ id: emailNotifications.id });
  return inserted.length === 1;
}
