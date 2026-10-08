import { useTranslations } from "./context";
import type { TranslationDictionary } from "./types";
export type AttentionCopy = TranslationDictionary["attention"];
export function useAttentionCopy(): AttentionCopy {
  return useTranslations().attention;
}
