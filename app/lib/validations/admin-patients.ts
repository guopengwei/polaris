import { z } from "zod";

const nameField = z
  .string({ required_error: "Patient name is required." })
  .trim()
  .min(2, "Name must be at least 2 characters.")
  .max(120, "Name must be under 120 characters.");

const emailField = z
  .string({ required_error: "Email is required." })
  .trim()
  .min(3, "Email is required.")
  .max(190, "Email is too long.")
  .email("Enter a valid email address.");

const patientIdField = z
  .string({ required_error: "Patient is required." })
  .trim()
  .min(8, "Patient ID is required.");

const relationshipIdField = z
  .string({ required_error: "Support connection is required." })
  .trim()
  .min(8, "Relationship ID is required.");

const shortTextField = z
  .string()
  .trim()
  .max(190, "Keep this under 190 characters.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

const languageField = z
  .string()
  .trim()
  .max(80, "Language must be under 80 characters.")
  .optional()
  .transform((value) => (value && value.length > 0 ? value : null));

const dateField = z
  .string()
  .trim()
  .optional()
  .refine(
    (value) => !value || /^\d{4}-\d{2}-\d{2}$/.test(value),
    "Use YYYY-MM-DD format.",
  )
  .transform((value) => (value && value.length > 0 ? value : null));

const accessLevelField = z.enum(["view", "edit"], {
  required_error: "Choose a permission level.",
});

const statusField = z.enum(["pending", "accepted", "revoked"]);

const relationshipField = z
  .string()
  .trim()
  .max(120, "Relationship must be under 120 characters.")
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

export const adminPatientCreateSchema = z.object({
  intent: z.literal("admin:patient:create"),
  name: nameField,
  email: emailField,
  ...profileFields,
});

export const adminPatientUpdateSchema = z.object({
  intent: z.literal("admin:patient:update"),
  patientId: patientIdField,
  name: nameField.optional(),
  email: emailField.optional(),
  ...profileFields,
});

export const adminPatientDeleteSchema = z.object({
  intent: z.literal("admin:patient:delete"),
  patientId: patientIdField,
});

export const adminSupportAddSchema = z.object({
  intent: z.literal("admin:patient.support:add"),
  patientId: patientIdField,
  caregiverEmail: emailField,
  relationship: relationshipField,
  accessLevel: accessLevelField,
  status: statusField.optional(),
});

export const adminSupportUpdateSchema = z.object({
  intent: z.literal("admin:patient.support:update"),
  patientId: patientIdField,
  relationshipId: relationshipIdField,
  relationship: relationshipField,
  accessLevel: accessLevelField.optional(),
  status: statusField.optional(),
});

export const adminSupportRemoveSchema = z.object({
  intent: z.literal("admin:patient.support:remove"),
  patientId: patientIdField,
  relationshipId: relationshipIdField,
});

export const adminPatientMutationSchema = z.discriminatedUnion("intent", [
  adminPatientCreateSchema,
  adminPatientUpdateSchema,
  adminPatientDeleteSchema,
  adminSupportAddSchema,
  adminSupportUpdateSchema,
  adminSupportRemoveSchema,
]);

export type AdminPatientActionInput = z.input<
  typeof adminPatientMutationSchema
>;
export type AdminPatientActionSubmission = z.infer<
  typeof adminPatientMutationSchema
>;
