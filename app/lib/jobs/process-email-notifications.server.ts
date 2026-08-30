import type { Env } from "@workers/shared/bindings";
import { and, eq, isNull, lt, lte, or } from "drizzle-orm";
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
import type { LanguageCode, TranslationDictionary } from "~/lib/i18n/types";
import { sendEmail } from "~/lib/services/email-sender.server";
import { reportError } from "~/lib/utils/error-reporting.server";

// Email template rendering with Handlebars-style syntax
function renderTemplate(
  template: string,
  data: Record<string, unknown>,
): string {
  let result = template;

  // Replace simple variables {{var}}
  for (const [key, value] of Object.entries(data)) {
    const regex = new RegExp(`{{${key}}}`, "g");
    result = result.replace(regex, String(value ?? ""));
  }

  // Handle {{#if var}} blocks
  result = result.replace(
    /{{#if\s+(\w+)}}([\s\S]*?){{\/if}}/g,
    (_, varName, content) => {
      return data[varName] ? content : "";
    },
  );

  // Clean up remaining template syntax
  result = result.replace(/{{#each.*?}}[\s\S]*?{{\/each}}/g, "");

  return result;
}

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

type TaskReminderCopyBundle = TranslationDictionary["emails"]["taskReminder"];
type LocalizedTemplate =
  TranslationDictionary["emails"]["templates"][keyof TranslationDictionary["emails"]["templates"]];

type TaskReminderTemplateId =
  | "todo_created"
  | "todo_due_soon"
  | "todo_due_urgent";

const taskReminderTemplateIds = new Set<TaskReminderTemplateId>([
  "todo_created",
  "todo_due_soon",
  "todo_due_urgent",
]);

function getTaskReminderCopy(language: LanguageCode): TaskReminderCopyBundle {
  return getMergedDictionary(language).emails.taskReminder;
}

function getLocalizedTemplate(
  templateId: string,
  language: LanguageCode,
): { subject: string; htmlBody: string; textBody?: string } | null {
  const localized = (
    getMergedDictionary(language).emails as {
      templates?: Record<string, LocalizedTemplate>;
    }
  ).templates?.[templateId];

  if (!localized) return null;

  return {
    subject: localized.subject,
    htmlBody: localized.html,
    textBody: localized.text,
  };
}

function renderTaskReminderTemplates(
  templateId: TaskReminderTemplateId,
  language: LanguageCode,
  data: Record<string, unknown>,
) {
  const copy = getTaskReminderCopy(language);
  const strings =
    templateId === "todo_created"
      ? copy.created
      : templateId === "todo_due_soon"
        ? copy.dueSoon
        : copy.dueUrgent;
  const replacePlaceholders = (value: string) =>
    value
      .replace("{title}", String(data.title ?? ""))
      .replace("{name}", String(data.firstName ?? ""));
  const subject = replacePlaceholders(strings.subject);
  const greeting = copy.common.greeting.replace(
    "{name}",
    String(data.firstName ?? ""),
  );
  const introWithCreator =
    templateId === "todo_created" ? copy.created.introWithCreator : undefined;
  const intro =
    templateId === "todo_created" && introWithCreator && data.createdByName
      ? introWithCreator.replace("{creator}", String(data.createdByName ?? ""))
      : strings.intro;

  const detailRow = (label: string, value?: unknown) => {
    if (!value) return "";
    return `<p><strong>${label}:</strong> ${value}</p>`;
  };

  const accent =
    templateId === "todo_due_urgent"
      ? "#dc2626"
      : templateId === "todo_due_soon"
        ? "#f59e0b"
        : "#0891b2";
  const panelBg =
    templateId === "todo_due_urgent"
      ? "#fef2f2"
      : templateId === "todo_due_soon"
        ? "#fffbeb"
        : "#ecfeff";

  const htmlBody = `
 <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
 <h2 style="color: ${accent};">${strings.heading}</h2>
 <p>${greeting}</p>
 <p>${intro}</p>
 <div style="background: ${panelBg}; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid ${accent};">
 <h3>${data.title ?? ""}</h3>
 ${detailRow(copy.common.labels.due, data.dueDate)}
 ${detailRow(copy.common.labels.priority, data.priority)}
 ${detailRow(copy.common.labels.category, data.category)}
 ${detailRow(copy.common.labels.notes, data.notes)}
 ${
   templateId === "todo_created" && data.createdByName
     ? detailRow(copy.common.labels.createdBy, data.createdByName)
     : ""
}
 </div>
 <p>${strings.closing}</p>
 <p><a href="${data.todosUrl ?? "#"}" style="background: ${accent}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">${
   copy.common.cta
}</a></p>
 <p>${copy.common.signature.replace(/\n/g, "<br>")}</p>
 </div>
 `;

  const textLines = [
    `${copy.common.labels.task}: ${data.title ?? ""}`,
    data.dueDate ? `${copy.common.labels.due}: ${data.dueDate}` : "",
    data.priority ? `${copy.common.labels.priority}: ${data.priority}` : "",
    data.category ? `${copy.common.labels.category}: ${data.category}` : "",
    data.notes ? `${copy.common.labels.notes}: ${data.notes}` : "",
    templateId === "todo_created" && data.createdByName
      ? `${copy.common.labels.createdBy}: ${data.createdByName}`
      : "",
  ].filter(Boolean);

  const textBody = `
${greeting}

${intro}

${textLines.join("\n")}

${strings.closing}

${copy.common.cta}: ${data.todosUrl ?? ""}

${copy.common.signature}
 `.trim();

  return { subject, htmlBody, textBody };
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
  } = {},
) {
  console.log("[Email Processor] Starting to process pending emails...");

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
        or(
          isNull(emailNotifications.retryCount),
          lt(emailNotifications.retryCount, maxRetries),
        ),
      ),
    )
    .limit(50); // Process in batches

  console.log(`[Email Processor] Found ${pendingEmails.length} pending emails`);

  let sent = 0;
  let failed = 0;

  for (const candidate of pendingEmails) {
    const leaseExpiresAt = new Date(now.getTime() + 5 * 60_000);
    const [notification] = await database
      .update(emailNotifications)
      .set({
        status: "processing",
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
          .where(eq(emailNotifications.id, notification.id));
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
      const template = taskReminderTemplateIds.has(
        notification.template as TaskReminderTemplateId,
      )
        ? renderTaskReminderTemplates(
            notification.template as TaskReminderTemplateId,
            language,
            data,
          )
        : getLocalizedTemplate(notification.template, language);

      if (!template) {
        console.error(`Unknown email template: ${notification.template}`);
        await database
          .update(emailNotifications)
          .set({
            status: "failed",
            lastError: `Unknown template: ${notification.template}`,
            leaseExpiresAt: null,
            updatedAt: now,
          })
          .where(eq(emailNotifications.id, notification.id));
        failed++;
        continue;
      }

      // Render subject and body
      const subject = renderTemplate(template.subject, data);
      const renderedHtml = renderTemplate(template.htmlBody, data);
      const renderedText = template.textBody
        ? renderTemplate(template.textBody, data)
        : undefined;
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
            lastError: null,
            leaseExpiresAt: null,
            updatedAt: now,
          })
          .where(eq(emailNotifications.id, notification.id));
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
          .where(eq(emailNotifications.id, notification.id));
        failed++;
        console.error(
          `[Email Processor] Failed to send email: ${result.error}`,
        );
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
        .where(eq(emailNotifications.id, notification.id));

      failed++;

      reportError("Email notification processing error", error, {
        notificationId: notification.id,
        template: notification.template,
      });
    }
  }

  console.log(`[Email Processor] Completed: ${sent} sent, ${failed} failed`);

  return { sent, failed, total: pendingEmails.length };
}
