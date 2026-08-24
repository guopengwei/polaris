import { z } from "zod/v3";

export const createProxyPatientSchema = z.object({
  name: z.string().min(1).max(200),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  primaryDiagnosis: z.string().max(500).optional(),
  diagnosisStage: z.string().max(100).optional(),
  preferredLanguage: z.string().max(10).optional(),
});

export const updateProxyPatientProfileSchema = createProxyPatientSchema.pick({
  name: true,
  dateOfBirth: true,
  primaryDiagnosis: true,
  diagnosisStage: true,
});
