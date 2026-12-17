import type { Env } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { and, desc, eq, isNull, lte, ne, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { db } from "~/lib/database/db.server";
import type * as schema from "~/lib/database/schema";
import { emailNotifications } from "~/lib/database/schema";
import {
  DEFAULT_LANGUAGE,
  getLanguageMetadata,
  isLanguageCode,
} from "~/lib/i18n/config";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import { resolveLanguagePreference } from "~/lib/i18n/server";
import type { LanguageCode } from "~/lib/i18n/types";
import { createLogger } from "~/lib/observability/logger";
import { invitationInbox } from "~/lib/services/caregiver-notice-links.server";
import {
  beginEmailSubmission,
  reconcileAcceptedEmails,
  recordEmailReceipt,
} from "~/lib/services/email-delivery-receipts.server";
import { sendEmail } from "~/lib/services/email-sender.server";
import { emailSubmissionFence } from "~/lib/services/email-submission-fence.server";
import { renderEmailNotification } from "~/lib/services/notification-renderer.server";
import { isTaskMail, renderTaskNotice } from "~/lib/services/task-mail.server";
import { reportError } from "~/lib/utils/error-reporting.server";

const logger = /* @__PURE__ */ createLogger("jobs.process-email-notifications");

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function appendLocaleAvailabilityNotice(options: {
  html: string;
  text?: string;
  requestedLanguage: LanguageCode;
  effectiveLanguage: LanguageCode;
  fallbackReason: ReturnType<
    typeof resolveLanguagePreference
  >["fallbackReason"];
}) {
  if (!options.fallbackReason) {
    return { html: options.html, text: options.text };
  }
  const dictionary = getMergedDictionary(options.effectiveLanguage);
  const language = getLanguageMetadata(options.requestedLanguage);
  const notice = formatTranslation(
    dictionary.common.localeAvailability.emailNoticeTemplate,
    { language: language.nativeName },
  );
  return {
    html: [options.html, "<p>", escapeHtml(notice), "</p>"].join(""), // i18n-scan-ignore -- structural HTML wrapper; notice text is localized above.
    text: options.text ? `${options.text}\n\n${notice}` : notice,
  };
}

/**
 * Process pending email notifications from the database
 * This should be called periodically by the notifications worker
 */
export async function processEmailNotifications(
  env?: Env,
  options: {
    database?: DrizzleD1Database<typeof schema>;
    send?: typeof sendEmail;
    now?: Date;
    notificationId?: string;
  } = {},
) {
  logger.info("[Email Processor] Starting to process pending emails...");

  const database = options.database ?? (env ? getWorkerDb(env) : db);
  const send =
    options.send ??
    ((message: Parameters<typeof sendEmail>[0]) => sendEmail(message, env));
  const selectedAt = options.now ?? new Date();
  await reconcileAcceptedEmails(database, options.notificationId);
  const maxRetries = 3;

  // Fetch pending notifications that are ready to be sent
  const pendingEmails = await database
    .select()
    .from(emailNotifications)
    .where(
      and(
        ne(emailNotifications.template, "report_email"),
        options.notificationId
          ? eq(emailNotifications.id, options.notificationId)
          : undefined,
        or(
          eq(emailNotifications.status, "pending"),
          and(
            eq(emailNotifications.status, "processing"),
            or(
              isNull(emailNotifications.leaseExpiresAt),
              lte(emailNotifications.leaseExpiresAt, selectedAt),
            ),
          ),
        ),
        or(
          isNull(emailNotifications.scheduledAt),
          lte(emailNotifications.scheduledAt, selectedAt),
        ),
      ),
    )
    .orderBy(
      desc(sql`${emailNotifications.priority}='high'`),
      emailNotifications.createdAt,
      emailNotifications.id,
    )
    .limit(50); // Process in batches

  logger.info("Pending email notifications found", {
    count: pendingEmails.length,
  });

  let sent = 0;
  let failed = 0;

  for (const candidate of pendingEmails) {
    const now = options.now ?? new Date();
    const leaseToken = crypto.randomUUID();
    const leaseExpiresAt = new Date(now.getTime() + 5 * 60_000);
    const [notification] = await database
      .update(emailNotifications)
      .set({
        status: "processing",
        leaseToken,
        leaseExpiresAt,
        updatedAt: now,
      })
      .where(
        and(
          eq(emailNotifications.id, candidate.id),
          ne(emailNotifications.template, "report_email"),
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
      .returning();
    if (!notification) continue;
    let submissionStarted = false;
    try {
      // Skip if already retried too many times
      if ((notification.retryCount ?? 0) >= maxRetries) {
        await database
          .update(emailNotifications)
          .set({
            status: "failed",
            lastError: `Max retries (${maxRetries}) exceeded`,
            leaseExpiresAt: null,
            updatedAt: now,
          })
          .where(
            and(
              eq(emailNotifications.id, notification.id),
              eq(emailNotifications.leaseToken, leaseToken),
            ),
          );
        failed++;
        continue;
      }

      // Parse notification data
      const data = notification.data
        ? (JSON.parse(notification.data) as Record<string, unknown>)
        : {};

      const requestedLanguage: LanguageCode = isLanguageCode(
        data.requestedLanguage,
      )
        ? data.requestedLanguage
        : isLanguageCode(data.language)
          ? data.language
          : DEFAULT_LANGUAGE;
      const languageResolution = resolveLanguagePreference(
        requestedLanguage,
        "stored",
      );
      const language = languageResolution.effectiveLanguage;

      // Queued and retried invitations from older writers may still point at
      // a patient-only route. Always render against the current trusted origin.
      if (
        notification.template === "caregiver_invitation_sent" ||
        notification.template === "caregiver_invitation_resent"
      )
        data.acceptInvitationUrl = invitationInbox(env?.APP_BASE_URL);

      // Resolve localized templates at send time using the stored language.
      const template = isTaskMail(notification.template)
        ? renderTaskNotice(notification.template, language, env?.APP_BASE_URL)
        : renderEmailNotification(notification.template, language, data);

      if (!template) {
        logger.error("Unknown email template");
        await database
          .update(emailNotifications)
          .set({
            status: "failed",
            lastError: `Unknown template: ${notification.template}`,
            leaseExpiresAt: null,
            updatedAt: now,
          })
          .where(
            and(
              eq(emailNotifications.id, notification.id),
              eq(emailNotifications.leaseToken, leaseToken),
            ),
          );
        failed++;
        continue;
      }

      // Render subject and body
      const subject = template.subject;
      const renderedHtml = template.htmlBody;
      const renderedText = template.textBody;
      const { html, text } = appendLocaleAvailabilityNotice({
        html: renderedHtml,
        text: renderedText,
        requestedLanguage,
        effectiveLanguage: language,
        fallbackReason: languageResolution.fallbackReason,
      });

      const submittingAt = options.now ?? new Date();
      if (
        !(await beginEmailSubmission(
          database,
          notification.id,
          leaseToken,
          submittingAt,
          emailSubmissionFence(notification, data, submittingAt),
        ))
      ) {
        await database
          .update(emailNotifications)
          .set({
            status: "cancelled",
            leaseToken: null,
            leaseExpiresAt: null,
            lastError: "delivery_authority_changed",
            updatedAt: submittingAt,
          })
          .where(
            and(
              eq(emailNotifications.id, notification.id),
              eq(emailNotifications.status, "processing"),
              eq(emailNotifications.leaseToken, leaseToken),
            ),
          );
        continue;
      }
      submissionStarted = true;
      const result = await send({
        to: notification.to,
        subject,
        html,
        text,
      });

      if (result.success && result.messageId) {
        await recordEmailReceipt(
          database,
          notification.id,
          leaseToken,
          result.messageId,
          options.now ?? new Date(),
        );
        sent++;
      } else if (result.submissionUnconfirmed || result.success) {
        failed++;
        logger.warn("Email submission requires receipt reconciliation", {
          notificationId: notification.id,
        });
      } else {
        submissionStarted = false;
        // Mark as failed and increment retry count
        await database
          .update(emailNotifications)
          .set({
            status:
              (notification.retryCount ?? 0) + 1 >= maxRetries
                ? "failed"
                : "pending",
            lastError: result.error ?? "Unknown error",
            retryCount: (notification.retryCount ?? 0) + 1,
            leaseExpiresAt: null,
            updatedAt: now,
          })
          .where(
            and(
              eq(emailNotifications.id, notification.id),
              eq(emailNotifications.leaseToken, leaseToken),
            ),
          );
        failed++;
        logger.error("Email delivery failed");
      }
    } catch (error) {
      if (submissionStarted) {
        failed++;
        logger.warn("Email submission requires receipt reconciliation", {
          notificationId: notification.id,
        });
        continue;
      }
      // Handle unexpected errors
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      await database
        .update(emailNotifications)
        .set({
          status:
            (notification.retryCount ?? 0) + 1 >= maxRetries
              ? "failed"
              : "pending",
          lastError: errorMessage,
          retryCount: (notification.retryCount ?? 0) + 1,
          leaseExpiresAt: null,
          updatedAt: now,
        })
        .where(
          and(
            eq(emailNotifications.id, notification.id),
            eq(emailNotifications.leaseToken, leaseToken),
          ),
        );

      failed++;

      reportError("Email notification processing error", error, {
        notificationId: notification.id,
        template: notification.template,
      });
    }
  }

  logger.info("Email notification processing completed", { sent, failed });

  return { sent, failed, total: pendingEmails.length };
}
