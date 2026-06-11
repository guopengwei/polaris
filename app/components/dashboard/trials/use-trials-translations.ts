import { useTranslations } from "~/lib/i18n/context";

export function useTrialsTranslations() {
  const translations = useTranslations().dashboard.trials;
  if (!translations) {
    throw new Error("Missing dashboard.trials translations");
  }
  return translations;
}

export type TrialsTranslations = ReturnType<typeof useTrialsTranslations>;
