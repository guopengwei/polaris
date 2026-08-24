import { z } from "zod/v3";

import { isLanguageCode } from "./config";
import type { LanguageCode } from "./types";

export const languageCodeSchema = z.custom<LanguageCode>((value) => {
  return typeof value === "string" && isLanguageCode(value);
}, "Unsupported language");

/** @deprecated All known languages are available; use languageCodeSchema. */
export const releasedLanguageCodeSchema = languageCodeSchema;

export const languageFormSchema = z.object({
  language: languageCodeSchema,
  returnTo: z.string().optional(),
});
