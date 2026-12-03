import { z } from "zod/v3";

export const DOCUMENT_METADATA_SCHEMA_VERSION = 1;
export const PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION = 3;

const schemaVersion = z.literal(DOCUMENT_METADATA_SCHEMA_VERSION).default(1);

export const documentMetadataSchema = z
  .object({
    schemaVersion,
    originalFileName: z.string().optional(),
    sanitizedFileName: z.string().optional(),
    warnings: z.array(z.string()).optional(),
  })
  .passthrough();

export const extractionMetadataSchema = z
  .object({
    schemaVersion,
    model: z.string().optional(),
    latencyMs: z.number().optional(),
    fallbackUsed: z.boolean().optional(),
  })
  .passthrough();

export const insightMetadataSchema = z
  .object({
    schemaVersion,
    checksum: z.string().optional(),
    storageKey: z.string().optional(),
    priority: z.string().optional(),
    chunkCount: z.number().int().nonnegative().optional(),
    chunkManifest: z.array(z.unknown()).optional(),
    contentType: z.string().optional(),
    textual: z.boolean().optional(),
    ingestStrategy: z.string().optional(),
    needsManualReview: z.boolean().optional(),
    manualReviewReason: z.string().optional(),
  })
  .passthrough();

export const patientSnapshotMetadataSchema = z
  .object({
    schemaVersion: z
      .union([
        z.literal(DOCUMENT_METADATA_SCHEMA_VERSION),
        z.literal(2),
        z.literal(PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION),
      ])
      .default(PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION),
    dataHash: z.string().optional(),
    documentIds: z.array(z.string()).optional(),
    condition: z
      .object({
        label: z.string(),
        source: z.enum(["profile", "diagnosis_entity"]),
        evidenceSource: z
          .enum([
            "profile",
            "diagnosis_entity",
            "admin_resolver",
            "user_confirmation",
          ])
          .optional(),
        selectionRule: z.enum([
          "explicit_profile",
          "oncology_primary_diagnosis_v1",
          "broad_profile_oncology_evidence_v3",
          "oncology_primary_diagnosis_admin_v3",
          "oncology_primary_diagnosis_ai_tie_break_v1",
          "caregiver_selected_diagnosis_v1",
          "user_selected_diagnosis_v1",
        ]),
        sourceDocumentId: z.string().optional(),
        sourceJobId: z.string().optional(),
        reviewerAuthority: z.string().optional(),
        provenance: z.enum(["record", "personal_knowledge"]).optional(),
        decisionId: z.string().optional(),
        selectedByUserId: z.string().optional(),
        selectedAt: z.string().datetime().optional(),
        resolverModel: z.string().optional(),
        resolverPromptVersion: z.number().int().positive().optional(),
        resolverVersion: z.literal(3).optional(),
        conditionFingerprint: z
          .string()
          .regex(/^[a-f0-9]{64}$/u)
          .optional(),
        canonicalGuidelineId: z.string().optional(),
        sourceDocumentIds: z.array(z.string()).optional(),
        sourceJobIds: z.array(z.string()).optional(),
        resolverConfidence: z.number().min(0).max(1).optional(),
        resolvedByAdminUserId: z.string().optional(),
        resolvedAt: z.string().datetime().optional(),
      })
      .optional(),
    researchContext: z
      .object({
        stage: z.string().nullable(),
        protocol: z.array(z.string()),
      })
      .optional(),
    conditionCandidates: z
      .array(
        z.object({
          label: z.string(),
          sourceDocumentId: z.string(),
          sourceJobId: z.string(),
        }),
      )
      .optional(),
    sourceInsights: z
      .array(
        z.object({
          documentId: z.string(),
          documentInsightId: z.string(),
          sourceJobId: z.string(),
        }),
      )
      .optional(),
  })
  .passthrough();

export type DocumentMetadata = z.infer<typeof documentMetadataSchema>;
export type ExtractionMetadata = z.infer<typeof extractionMetadataSchema>;
export type InsightMetadata = z.infer<typeof insightMetadataSchema>;
export type PatientSnapshotMetadata = z.infer<
  typeof patientSnapshotMetadataSchema
>;

function parseMetadataJson<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  value: string | null | undefined,
): z.infer<TSchema> | null {
  if (!value) return null;
  try {
    return schema.parse(JSON.parse(value));
  } catch {
    return null;
  }
}

function stampCurrentSchemaVersion(metadata: Record<string, unknown>) {
  return {
    ...metadata,
    schemaVersion: DOCUMENT_METADATA_SCHEMA_VERSION,
  };
}

export function parseDocumentMetadata(
  value: string | null | undefined,
): DocumentMetadata | null {
  return parseMetadataJson(documentMetadataSchema, value);
}

export function parseExtractionMetadata(
  value: string | null | undefined,
): ExtractionMetadata | null {
  return parseMetadataJson(extractionMetadataSchema, value);
}

export function parseInsightMetadata(
  value: string | null | undefined,
): InsightMetadata | null {
  return parseMetadataJson(insightMetadataSchema, value);
}

export function parsePatientSnapshotMetadata(
  value: string | null | undefined,
): PatientSnapshotMetadata | null {
  return parseMetadataJson(patientSnapshotMetadataSchema, value);
}

export function getSnapshotConditionLabel(
  value: string | null | undefined,
): string | null {
  return parsePatientSnapshotMetadata(value)?.condition?.label.trim() || null;
}

export function serializeDocumentMetadata(
  metadata: Record<string, unknown>,
): string {
  return JSON.stringify(
    documentMetadataSchema.parse(stampCurrentSchemaVersion(metadata)),
  );
}

export function serializeExtractionMetadata(
  metadata: Record<string, unknown>,
): string {
  return JSON.stringify(
    extractionMetadataSchema.parse(stampCurrentSchemaVersion(metadata)),
  );
}

export function serializeInsightMetadata(
  metadata: Record<string, unknown>,
): string {
  return JSON.stringify(
    insightMetadataSchema.parse(stampCurrentSchemaVersion(metadata)),
  );
}

export function serializePatientSnapshotMetadata(
  metadata: Record<string, unknown>,
): string {
  return JSON.stringify(
    patientSnapshotMetadataSchema.parse({
      ...metadata,
      schemaVersion: PATIENT_SNAPSHOT_METADATA_SCHEMA_VERSION,
    }),
  );
}
