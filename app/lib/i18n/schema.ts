import { z } from "zod";

import { isLanguageCode, isReleasedLanguageCode } from "./config";
import type { LanguageCode } from "./types";

export const languageCodeSchema = z.custom<LanguageCode>((value) => {
  return typeof value === "string" && isLanguageCode(value);
}, "Unsupported language");

export const releasedLanguageCodeSchema = z.custom<LanguageCode>((value) => {
  return typeof value === "string" && isReleasedLanguageCode(value);
}, "Language is not available yet");

export const languageFormSchema = z.object({
  language: releasedLanguageCodeSchema,
  returnTo: z.string().optional(),
});
