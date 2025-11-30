import { z } from "zod";

import { isLanguageCode } from "./config";
import type { LanguageCode } from "./types";

export const languageCodeSchema = z.custom<LanguageCode>((value) => {
  return typeof value === "string" && isLanguageCode(value);
}, "Unsupported language");

export const languageFormSchema = z.object({
  language: languageCodeSchema,
  returnTo: z.string().optional(),
});
