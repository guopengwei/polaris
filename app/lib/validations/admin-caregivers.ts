import { z } from "zod/v3";

import { CAREGIVER_ROLE_VALUES } from "~/lib/constants/roles";
import type { TranslationDictionary } from "~/lib/i18n/types";

export function createAdminCaregiverSchemas(dictionary: TranslationDictionary) {
  const adminCaregivers = dictionary.validation.adminCaregivers;
  const email = dictionary.validation.email;
  const adminName = dictionary.validation.adminName;

  const nameField = z
    .string({ required_error: adminCaregivers.caregiverNameRequired })
    .trim()
    .min(2, adminName.minLength)
    .max(120, adminName.maxLength);

  const emailField = z
    .string({ required_error: email.required })
    .trim()
    .min(3, email.required)
    .max(190, email.tooLong)
    .email(email.invalid);

  const caregiverIdField = z
    .string({ required_error: adminCaregivers.caregiverRequired })
    .trim()
    .min(8, adminCaregivers.caregiverIdRequired);

  const relationshipIdField = z
    .string({ required_error: adminCaregivers.connectionRequired })
    .trim()
    .min(8, adminCaregivers.relationshipIdRequired);

  const roleField = z.enum(CAREGIVER_ROLE_VALUES, {
    required_error: adminCaregivers.roleRequired,
  });

  const relationshipField = z
    .string()
    .trim()
    .max(120, adminCaregivers.relationshipTooLong)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

  const accessLevelField = z.enum(["view", "edit"], {
    required_error: adminCaregivers.permissionLevelRequired,
  });

  const statusField = z.enum(["pending", "accepted", "revoked"]);

  const adminCaregiverCreateSchema = z.object({
    intent: z.literal("admin:caregiver:create"),
    name: nameField,
    email: emailField,
    role: roleField,
  });

  const adminCaregiverUpdateSchema = z.object({
    intent: z.literal("admin:caregiver:update"),
    caregiverId: caregiverIdField,
    name: nameField.optional(),
    email: emailField.optional(),
    role: roleField.optional(),
    isProfessional: z.preprocess((value) => {
      if (value === undefined) return undefined;
      if (value === true || value === "true" || value === "on") return true;
      if (value === false || value === "false") return false;
      return value;
    }, z.boolean().optional()),
  });

  const adminCaregiverDeleteSchema = z.object({
    intent: z.literal("admin:caregiver:delete"),
    caregiverId: caregiverIdField,
  });

  const adminCaregiverPatientAddSchema = z.object({
    intent: z.literal("admin:caregiver.patient:add"),
    caregiverId: caregiverIdField,
    patientEmail: emailField,
    relationship: relationshipField,
    accessLevel: accessLevelField,
    status: statusField.optional(),
  });

  const adminCaregiverPatientUpdateSchema = z.object({
    intent: z.literal("admin:caregiver.patient:update"),
    caregiverId: caregiverIdField,
    relationshipId: relationshipIdField,
    grantRevision: z.coerce.number().int().nonnegative(),
    relationship: relationshipField,
    accessLevel: accessLevelField.optional(),
    status: statusField.optional(),
  });

  const adminCaregiverPatientRemoveSchema = z.object({
    intent: z.literal("admin:caregiver.patient:remove"),
    caregiverId: caregiverIdField,
    relationshipId: relationshipIdField,
  });

  const adminCaregiverMutationSchema = z.discriminatedUnion("intent", [
    adminCaregiverCreateSchema,
    adminCaregiverUpdateSchema,
    adminCaregiverDeleteSchema,
    adminCaregiverPatientAddSchema,
    adminCaregiverPatientUpdateSchema,
    adminCaregiverPatientRemoveSchema,
  ]);

  return {
    adminCaregiverCreateSchema,
    adminCaregiverUpdateSchema,
    adminCaregiverDeleteSchema,
    adminCaregiverPatientAddSchema,
    adminCaregiverPatientUpdateSchema,
    adminCaregiverPatientRemoveSchema,
    adminCaregiverMutationSchema,
  } as const;
}

export type AdminCaregiverSchemas = ReturnType<
  typeof createAdminCaregiverSchemas
>;
type AdminCaregiverMutationSchema =
  AdminCaregiverSchemas["adminCaregiverMutationSchema"];

export type AdminCaregiverActionInput = z.input<AdminCaregiverMutationSchema>;
export type AdminCaregiverActionSubmission =
  z.infer<AdminCaregiverMutationSchema>;
