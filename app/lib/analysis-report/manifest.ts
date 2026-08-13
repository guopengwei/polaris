import { z } from "zod";

import {
  type AnalysisReportEngine,
  getAnalysisReportVersions,
} from "./versioning";

export const ANALYSIS_REPORT_SOURCE_TYPES = [
  "patient",
  "guideline",
  "trial",
  "external",
] as const;

export type AnalysisReportSourceType =
  (typeof ANALYSIS_REPORT_SOURCE_TYPES)[number];

const sourceTypesByEngine = {
  guideline: new Set<AnalysisReportSourceType>(["patient", "guideline"]),
  second_opinion: new Set<AnalysisReportSourceType>(["patient", "guideline"]),
  trial_matcher: new Set<AnalysisReportSourceType>(["patient", "trial"]),
  deep_search: new Set<AnalysisReportSourceType>(["patient", "external"]),
  molecular_tumor_board: new Set<AnalysisReportSourceType>([
    "patient",
    "external",
  ]),
} as const satisfies Record<
  AnalysisReportEngine,
  ReadonlySet<AnalysisReportSourceType>
>;

const opaqueSourceIdSchema = z
  .string()
  .min(3)
  .max(80)
  .regex(
    /^(patient|guideline|trial|external):[a-z0-9][a-z0-9._-]*$/u,
    "Source IDs must be safe opaque references",
  );

const safeExternalUrlSchema = z
  .string()
  .url()
  .max(2_048)
  .refine((value) => {
    const parsed = new URL(value);
    return (
      parsed.protocol === "https:" &&
      !parsed.username &&
      !parsed.password &&
      parsed.hostname !== "localhost" &&
      parsed.hostname !== "127.0.0.1"
    );
  }, "Source URLs must be direct public HTTPS URLs");

export const analysisReportSourceV2Schema = z
  .object({
    id: opaqueSourceIdSchema,
    type: z.enum(ANALYSIS_REPORT_SOURCE_TYPES),
    title: z.string().trim().min(1).max(240),
    date: z.string().trim().min(4).max(40).nullable().optional(),
    freshness: z.enum(["current", "possibly_outdated", "outdated", "unknown"]),
    url: safeExternalUrlSchema.nullable().optional(),
  })
  .strict();

const evidenceRefsSchema = z.array(opaqueSourceIdSchema).max(40);
const patientSpecificDosePattern =
  /\b\d+(?:\.\d+)?\s*(?:mg|mcg|µg|g|ml|mL)\b/iu;
const treatmentDirectivePattern =
  /\b(?:recommend|advise|should|must)\s+(?:start|stop|take|use|receive|switch|increase|decrease)\b/iu;

export const analysisReportFindingV2Schema = z
  .object({
    id: z.string().trim().min(1).max(80),
    statement: z.string().trim().min(1).max(4_000),
    priority: z.enum(["urgent", "high", "standard", "low"]),
    certainty: z.enum(["high", "moderate", "low", "unknown"]),
    evidenceRefs: evidenceRefsSchema,
  })
  .strict();

const dataGapSchema = z
  .object({
    id: z.string().trim().min(1).max(80),
    title: z.string().trim().min(1).max(500),
    details: z.string().trim().min(1).max(4_000),
    priority: z.enum(["urgent", "high", "standard", "low"]),
    evidenceRefs: evidenceRefsSchema,
  })
  .strict();

const discussionItemSchema = z
  .object({
    id: z.string().trim().min(1).max(80),
    question: z.string().trim().min(1).max(2_000),
    priority: z.enum(["urgent", "high", "standard", "low"]),
    evidenceRefs: evidenceRefsSchema,
  })
  .strict();

export const analysisReportManifestV2Schema = z
  .object({
    schemaVersion: z.literal(2),
    promptVersion: z.number().int().positive(),
    engine: z.enum([
      "guideline",
      "second_opinion",
      "trial_matcher",
      "deep_search",
      "molecular_tumor_board",
    ]),
    audience: z.enum(["patient", "caregiver", "support", "admin"]),
    language: z.string().trim().min(2).max(35),
    generatedAt: z.string().datetime(),
    inputSnapshot: z
      .object({
        sourceRef: opaqueSourceIdSchema.refine(
          (value) => value.startsWith("patient:"),
          "Input snapshot must use a patient:* reference",
        ),
        contentHash: z
          .string()
          .regex(/^[a-f0-9]{64}$/u, "Input snapshot hash must be SHA-256"),
        generatedAt: z.string().datetime().nullable().optional(),
        documentCount: z.number().int().nonnegative().nullable().optional(),
      })
      .strict(),
    assessmentStatus: z.enum([
      "assessed",
      "partial",
      "insufficient_evidence",
      "not_assessed",
    ]),
    bottomLine: z.string().trim().min(1).max(4_000),
    keyFindings: z.array(analysisReportFindingV2Schema).max(50),
    dataGaps: z.array(dataGapSchema).max(50),
    discussionItems: z.array(discussionItemSchema).max(50),
    limitations: z.array(z.string().trim().min(1).max(2_000)).min(1).max(30),
    sources: z.array(analysisReportSourceV2Schema).max(100),
  })
  .strict()
  .superRefine((manifest, context) => {
    const target = getAnalysisReportVersions(manifest.engine);
    if (
      manifest.promptVersion !== target.promptVersion ||
      manifest.schemaVersion !== target.schemaVersion
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["promptVersion"],
        message: `Manifest versions do not match the current ${manifest.engine} contract`,
      });
    }

    const sourceIds = new Set<string>();
    for (const [index, source] of manifest.sources.entries()) {
      if (sourceIds.has(source.id)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sources", index, "id"],
          message: `Duplicate source reference: ${source.id}`,
        });
      }
      sourceIds.add(source.id);

      if (!source.id.startsWith(`${source.type}:`)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sources", index, "id"],
          message: "Source reference prefix must match its source type",
        });
      }

      if (!sourceTypesByEngine[manifest.engine].has(source.type)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sources", index, "type"],
          message: `Source type ${source.type} is not permitted for ${manifest.engine}`,
        });
      }

      if (source.type === "patient" && source.url) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sources", index, "url"],
          message: "Patient sources cannot expose direct URLs",
        });
      }
    }

    const validateRefs = (refs: string[], path: Array<string | number>) => {
      for (const [refIndex, reference] of refs.entries()) {
        if (!sourceIds.has(reference)) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [...path, refIndex],
            message: `Unknown source reference: ${reference}`,
          });
        }
      }
    };

    for (const [index, finding] of manifest.keyFindings.entries()) {
      if (finding.evidenceRefs.length === 0) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["keyFindings", index, "evidenceRefs"],
          message: "Every assessed finding must include evidence references",
        });
      }
      validateRefs(finding.evidenceRefs, [
        "keyFindings",
        index,
        "evidenceRefs",
      ]);
    }

    for (const [index, gap] of manifest.dataGaps.entries()) {
      validateRefs(gap.evidenceRefs, ["dataGaps", index, "evidenceRefs"]);
    }
    for (const [index, item] of manifest.discussionItems.entries()) {
      validateRefs(item.evidenceRefs, [
        "discussionItems",
        index,
        "evidenceRefs",
      ]);
    }

    const assertedClinicalText = [
      {
        path: ["bottomLine"] as Array<string | number>,
        value: manifest.bottomLine,
      },
      ...manifest.keyFindings.map((finding, index) => ({
        path: ["keyFindings", index, "statement"] as Array<string | number>,
        value: finding.statement,
      })),
    ];
    for (const entry of assertedClinicalText) {
      if (patientSpecificDosePattern.test(entry.value)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: entry.path,
          message:
            "Patient-specific dosing is not permitted in analysis reports",
        });
      }
      if (treatmentDirectivePattern.test(entry.value)) {
        context.addIssue({
          code: z.ZodIssueCode.custom,
          path: entry.path,
          message: "Treatment directives are not permitted in analysis reports",
        });
      }
    }
  });

export type AnalysisReportManifestV2 = z.infer<
  typeof analysisReportManifestV2Schema
>;
export type AnalysisReportSourceV2 = z.infer<
  typeof analysisReportSourceV2Schema
>;

export function validateAnalysisReportManifestV2(
  value: unknown,
): AnalysisReportManifestV2 {
  return analysisReportManifestV2Schema.parse(value);
}

export function getPermittedAnalysisSourceTypes(
  engine: AnalysisReportEngine,
): ReadonlySet<AnalysisReportSourceType> {
  return sourceTypesByEngine[engine];
}
