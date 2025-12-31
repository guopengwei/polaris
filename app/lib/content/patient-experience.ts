import type { TranslationDictionary } from "~/lib/i18n/types";

export function getLandingContent(dictionary: TranslationDictionary) {
  return dictionary.supportWorkspace.patientExperience.landingContent;
}

export function getDashboardContent(dictionary: TranslationDictionary) {
  return dictionary.supportWorkspace.patientExperience.dashboardContent;
}

export function getReminderContent(dictionary: TranslationDictionary) {
  return dictionary.supportWorkspace.patientExperience.reminderContent;
}
