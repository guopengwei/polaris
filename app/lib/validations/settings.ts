import { z } from "zod";

import { fallbackDictionary } from "~/lib/i18n/dictionaries";
import type { TranslationDictionary } from "~/lib/i18n/types";

export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
];

export function createAccountSchema(dictionary: TranslationDictionary) {
  const requiredMessage = dictionary.validation.file.required;
  const maxSizeMessage = dictionary.common.avatarSelector.fileSizeError.replace(
    "{maxSize}",
    `${MAX_FILE_SIZE / 1024 / 1024}MB`,
  );
  const fileTypeMessage = dictionary.common.avatarSelector.fileTypeError;

  return z.discriminatedUnion("intent", [
    z.object({
      intent: z.literal("delete-account"),
    }),
    z.object({
      intent: z.literal("delete-avatar"),
    }),
    z.object({
      intent: z.literal("set-avatar"),
      image: z
        .instanceof(File)
        .refine((file) => file.size > 0, requiredMessage)
        .refine((file) => file.size <= MAX_FILE_SIZE, maxSizeMessage)
        .refine(
          (file) => ACCEPTED_IMAGE_TYPES.includes(file.type),
          fileTypeMessage,
        ),
    }),
  ]);
}

export const accountSchema = createAccountSchema(fallbackDictionary);
