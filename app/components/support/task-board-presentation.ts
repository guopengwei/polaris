import type { TranslationDictionary } from "~/lib/i18n/types";
import type { SupportTaskItem } from "~/lib/types/support";

export type TaskBoardTranslations =
  TranslationDictionary["dashboard"]["support"]["taskBoard"];

export const priorityVariant: Record<
  SupportTaskItem["priority"],
  "secondary" | "default" | "outline" | "destructive"
> = {
  low: "secondary",
  normal: "outline",
  high: "default",
  urgent: "destructive",
};

export function translateError(
  code: string | undefined,
  t: TaskBoardTranslations,
): string {
  if (!code) return "";
  const map = t.errors as Record<string, string | undefined>;
  return map?.[code] ?? code;
}
