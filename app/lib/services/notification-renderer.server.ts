import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode, TranslationDictionary } from "~/lib/i18n/types";
import { renderCareReminder } from "./care-reminder-template.server";
import {
  escapeHtml,
  sanitizeEmailTemplateUrl,
  stripControlCharacters,
} from "./email-template-safety";

type LocalizedTemplate =
  TranslationDictionary["emails"]["templates"][keyof TranslationDictionary["emails"]["templates"]];
type TaskReminderCopyBundle = TranslationDictionary["emails"]["taskReminder"];
type ResolvedEmailTemplate = {
  subject: string;
  htmlBody: string;
  textBody?: string;
};
export type TaskReminderTemplateId =
  | "todo_created"
  | "todo_due_soon"
  | "todo_due_urgent";

type TemplateRenderMode = "html" | "text" | "subject";

export function renderTemplateVariable(
  key: string,
  value: unknown,
  mode: TemplateRenderMode,
): string {
  const normalized = /url$/iu.test(key)
    ? sanitizeEmailTemplateUrl(value)
    : String(value ?? "");
  if (mode === "subject") {
    return stripControlCharacters(normalized);
  }
  return mode === "html" ? escapeHtml(normalized) : normalized;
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

export const taskReminderTemplateIds = new Set<TaskReminderTemplateId>([
  "todo_created",
  "todo_due_soon",
  "todo_due_urgent",
]);

function getTaskReminderCopy(language: LanguageCode): TaskReminderCopyBundle {
  return getMergedDictionary(language).emails.taskReminder;
}

function renderTaskReminderTemplate(
  templateId: TaskReminderTemplateId,
  language: LanguageCode,
  data: Record<string, unknown>,
): ResolvedEmailTemplate {
  const copy = getTaskReminderCopy(language);
  const strings =
    templateId === "todo_created"
      ? copy.created
      : templateId === "todo_due_soon"
        ? copy.dueSoon
        : copy.dueUrgent;
  const replacePlaceholders = (value: string) =>
    value
      .replace(
        "{title}",
        renderTemplateVariable("title", data.title, "subject"),
      )
      .replace(
        "{name}",
        renderTemplateVariable("name", data.firstName, "subject"),
      );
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
    return `<p><strong>${escapeHtml(label)}:</strong> ${escapeHtml(String(value))}</p>`;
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
 <p>${escapeHtml(greeting)}</p>
 <p>${escapeHtml(intro)}</p>
 <div style="background: ${panelBg}; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid ${accent};">
 <h3>${escapeHtml(String(data.title ?? ""))}</h3>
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
 <p>${escapeHtml(strings.closing)}</p>
 <p><a href="${escapeHtml(sanitizeEmailTemplateUrl(data.todosUrl))}" style="background: ${accent}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">${escapeHtml(
   copy.common.cta,
 )}</a></p>
 <p>${escapeHtml(copy.common.signature).replace(/\n/g, "<br>")}</p>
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

${copy.common.cta}: ${sanitizeEmailTemplateUrl(data.todosUrl)}

${copy.common.signature}
 `.trim();

  return { subject, htmlBody, textBody };
}

export function resolveEmailTemplate(
  templateId: string,
  language: LanguageCode,
  data: Record<string, unknown> = {},
): ResolvedEmailTemplate | null {
  if (taskReminderTemplateIds.has(templateId as TaskReminderTemplateId)) {
    return renderTaskReminderTemplate(
      templateId as TaskReminderTemplateId,
      language,
      data,
    );
  }

  return getLocalizedTemplate(templateId, language);
}

export function renderEmailNotification(
  templateId: string,
  language: LanguageCode,
  data: Record<string, unknown>,
) {
  if (templateId === "care_reminder")
    return renderCareReminder(
      language,
      data,
      sanitizeEmailTemplateUrl(data.dashboardUrl),
    );
  const template = resolveEmailTemplate(templateId, language, data);
  if (!template) return null;
  if (taskReminderTemplateIds.has(templateId as TaskReminderTemplateId))
    return template;
  const render = (value: string, mode: TemplateRenderMode) =>
    value
      .replace(/{{#if\s+(\w+)}}([\s\S]*?){{\/if}}/g, (_, key, body) =>
        data[key] ? body : "",
      )
      .replace(/{{#each.*?}}[\s\S]*?{{\/each}}/g, "")
      .replace(/{{(\w+)}}/g, (_, key) =>
        renderTemplateVariable(key, data[key], mode),
      );
  return {
    subject: render(template.subject, "subject"),
    htmlBody: render(template.htmlBody, "html"),
    textBody: template.textBody ? render(template.textBody, "text") : undefined,
  };
}
