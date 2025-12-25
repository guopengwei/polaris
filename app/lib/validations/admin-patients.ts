import { z } from "zod";

import { fallbackDictionary } from "~/lib/i18n/dictionaries";
import type { TranslationDictionary } from "~/lib/i18n/types";

export function createAdminPatientSchemas(dictionary: TranslationDictionary) {
  const adminPatients = dictionary.validation.adminPatients;
  const email = dictionary.validation.email;
  const adminName = dictionary.validation.adminName;

  const nameField = z
    .string({ required_error: adminPatients.patientNameRequired })
    .trim()
    .min(2, adminName.minLength)
    .max(120, adminName.maxLength);

  const emailField = z
    .string({ required_error: email.required })
    .trim()
    .min(3, email.required)
    .max(190, email.tooLong)
    .email(email.invalid);

  const patientIdField = z
    .string({ required_error: adminPatients.patientRequired })
    .trim()
    .min(8, adminPatients.patientIdRequired);

  const relationshipIdField = z
    .string({ required_error: adminPatients.supportConnectionRequired })
    .trim()
    .min(8, adminPatients.relationshipIdRequired);

  const shortTextField = z
    .string()
    .trim()
    .max(190, adminPatients.keepUnder190)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

  const languageField = z
    .string()
    .trim()
    .max(80, adminPatients.languageTooLong)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

  const dateField = z
    .string()
    .trim()
    .optional()
    .refine(
      (value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value),
      adminPatients.dateFormatYyyyMmDd,
    )
    .transform((value) => (value && value.length > 0 ? value : null));

  const accessLevelField = z.enum(["view", "edit"], {
    required_error: adminPatients.permissionLevelRequired,
  });

  const statusField = z.enum(["pending", "accepted", "revoked"]);

  const relationshipField = z
    .string()
    .trim()
    .max(120, adminPatients.relationshipTooLong)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : null));

  const profileFields = {
    preferredName: shortTextField,
    preferredLanguage: languageField,
    dateOfBirth: dateField,
    primaryDiagnosis: shortTextField,
    diagnosisStage: shortTextField,
    careFacility: shortTextField,
    oncologyLead: shortTextField,
  };

  const adminPatientCreateSchema = z.object({
    intent: z.literal("admin:patient:create"),
    name: nameField,
    email: emailField,
    ...profileFields,
  });

  const adminPatientUpdateSchema = z.object({
    intent: z.literal("admin:patient:update"),
    patientId: patientIdField,
    name: nameField.optional(),
    email: emailField.optional(),
    ...profileFields,
  });

  const adminPatientDeleteSchema = z.object({
    intent: z.literal("admin:patient:delete"),
    patientId: patientIdField,
  });

  const adminSupportAddSchema = z.object({
    intent: z.literal("admin:patient.support:add"),
    patientId: patientIdField,
    caregiverEmail: emailField,
    relationship: relationshipField,
    accessLevel: accessLevelField,
    status: statusField.optional(),
  });

  const adminSupportUpdateSchema = z.object({
    intent: z.literal("admin:patient.support:update"),
    patientId: patientIdField,
    relationshipId: relationshipIdField,
    relationship: relationshipField,
    accessLevel: accessLevelField.optional(),
    status: statusField.optional(),
  });

  const adminSupportRemoveSchema = z.object({
    intent: z.literal("admin:patient.support:remove"),
    patientId: patientIdField,
    relationshipId: relationshipIdField,
  });

  const adminPatientMutationSchema = z.discriminatedUnion("intent", [
    adminPatientCreateSchema,
    adminPatientUpdateSchema,
    adminPatientDeleteSchema,
    adminSupportAddSchema,
    adminSupportUpdateSchema,
    adminSupportRemoveSchema,
  ]);

  return {
    adminPatientCreateSchema,
    adminPatientUpdateSchema,
    adminPatientDeleteSchema,
    adminSupportAddSchema,
    adminSupportUpdateSchema,
    adminSupportRemoveSchema,
    adminPatientMutationSchema,
  } as const;
}

export type AdminPatientSchemas = ReturnType<typeof createAdminPatientSchemas>;

const fallbackSchemas = createAdminPatientSchemas(fallbackDictionary);

export const adminPatientCreateSchema =
  fallbackSchemas.adminPatientCreateSchema;
export const adminPatientUpdateSchema =
  fallbackSchemas.adminPatientUpdateSchema;
export const adminPatientDeleteSchema =
  fallbackSchemas.adminPatientDeleteSchema;
export const adminSupportAddSchema = fallbackSchemas.adminSupportAddSchema;
export const adminSupportUpdateSchema =
  fallbackSchemas.adminSupportUpdateSchema;
export const adminSupportRemoveSchema =
  fallbackSchemas.adminSupportRemoveSchema;
export const adminPatientMutationSchema =
  fallbackSchemas.adminPatientMutationSchema;

export type AdminPatientActionInput = z.input<
  typeof adminPatientMutationSchema
>;
export type AdminPatientActionSubmission = z.infer<
  typeof adminPatientMutationSchema
>;
