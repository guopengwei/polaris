import { z } from "zod/v3";

import type { TranslationDictionary } from "~/lib/i18n/types";

function normalizeEmptyString(value: unknown) {
  return typeof value === "string" && value.trim().length === 0
    ? undefined
    : value;
}

export function createAdminUserSchemas(dictionary: TranslationDictionary) {
  const adminUsers = dictionary.validation.adminUsers;

  const userIdField = z
    .string({ required_error: adminUsers.userIdRequired })
    .trim()
    .min(8, adminUsers.userIdRequired);

  const amountField = z.preprocess(
    normalizeEmptyString,
    z.coerce
      .number({
        required_error: adminUsers.amountRequired,
        invalid_type_error: adminUsers.amountInvalid,
      })
      .int(adminUsers.amountInvalid)
      .refine((value) => value !== 0, adminUsers.amountCannotBeZero)
      .refine(
        (value) => Math.abs(value) <= 1_000_000,
        adminUsers.amountTooLarge,
      ),
  );

  const reasonField = z
    .string({ required_error: adminUsers.reasonRequired })
    .trim()
    .min(3, adminUsers.reasonRequired)
    .max(190, adminUsers.reasonTooLong);

  const adminUserCreditAdjustmentSchema = z.object({
    intent: z.literal("admin:user:credits-adjust"),
    operationId: z.string().uuid(),
    userId: userIdField,
    amount: amountField,
    reason: reasonField,
  });

  return {
    adminUserCreditAdjustmentSchema,
  } as const;
}

export type AdminUserSchemas = ReturnType<typeof createAdminUserSchemas>;
