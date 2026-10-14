import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";
import { escapeHtml } from "./email-template-safety";

export function renderCareReminder(
  language: LanguageCode,
  data: Record<string, unknown>,
  dashboardUrl: string,
) {
  const dictionary = getMergedDictionary(language);
  const copy = dictionary.dashboard.settings.pages.notifications;
  const cadence =
    data.cadence === "weekly"
      ? "weekly"
      : data.cadence === "monthly"
        ? "monthly"
        : "daily";
  const subject = `${copy.title} · ${copy.form.cadenceOptions[cadence]}`;
  const textBody = [
    subject,
    `${dictionary.supportWorkspace.summary.documents.title}: ${Number(data.documents) || 0}`,
    `${dictionary.supportWorkspace.biomarkers.cardTitle}: ${Number(data.labs) || 0}`,
    `${dictionary.supportWorkspace.summary.tasks.title}: ${Number(data.tasks) || 0}`,
    dashboardUrl,
  ].join("\n");
  return {
    subject,
    textBody,
    htmlBody: `<div>${textBody
      .split("\n")
      .map((line) => `<p>${escapeHtml(line)}</p>`)
      .join("")}</div>`,
  };
}
