import type { Env } from "@workers/shared/bindings";
import { and, eq, isNull, lte, ne, or } from "drizzle-orm";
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
import { renderEmailNotification } from "~/lib/services/email-notifications.server";
import { sendEmail } from "~/lib/services/email-sender.server";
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
  _env?: Env,
  options: {
    database?: DrizzleD1Database<typeof schema>;
    send?: typeof sendEmail;
    now?: Date;
    notificationId?: string;
  } = {},
) {
  logger.info("[Email Processor] Starting to process pending emails...");

  const database = options.database ?? db;
  const send = options.send ?? sendEmail;
  const now = options.now ?? new Date();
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
              lte(emailNotifications.leaseExpiresAt, now),
            ),
          ),
        ),
        or(
          isNull(emailNotifications.scheduledAt),
          lte(emailNotifications.scheduledAt, now),
        ),
      ),
    )
    .limit(50); // Process in batches

  logger.info("Pending email notifications found", {
    count: pendingEmails.length,
  });

  let sent = 0;
  let failed = 0;

  for (const candidate of pendingEmails) {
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

      const requestedLanguage: LanguageCode = isLanguageCode(data.language)
        ? data.language
        : DEFAULT_LANGUAGE;
      const languageResolution = resolveLanguagePreference(
        requestedLanguage,
        "stored",
      );
      const language = languageResolution.effectiveLanguage;

      // Resolve localized templates at send time using the stored language.
      const template = renderEmailNotification(
        notification.template,
        language,
        data,
      );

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

      // Send email using the real email sender
      const result = await send({
        to: notification.to,
        subject,
        html,
        text,
      });

      if (result.success) {
        // Mark as sent
        await database
          .update(emailNotifications)
          .set({
            status: "sent",
            sentAt: now,
            providerMessageId: result.messageId ?? null,
            lastError: null,
            leaseExpiresAt: null,
            updatedAt: now,
          })
          .where(
            and(
              eq(emailNotifications.id, notification.id),
              eq(emailNotifications.leaseToken, leaseToken),
            ),
          );
        sent++;
      } else {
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
