import { z } from "zod/v3";
import { findClinicalDirectiveIssues } from "./manifest";

export const MTB_PROMPT_VERSIONS = {
  legacy: 4,
  baseline: 5,
  enhanced: 6,
  grounded: 7,
  structured: 8,
} as const;

export function isMtbGoogleSearchEnabled(
  env: { GROUNDED_EVIDENCE_V1_MTB?: string },
  promptVersion: number,
) {
  return (
    env.GROUNDED_EVIDENCE_V1_MTB === "true" &&
    promptVersion >= MTB_PROMPT_VERSIONS.grounded
  );
}

export function resolveMolecularTumorBoardReportVersions(env: object): {
  promptVersion: 4 | 5 | 6 | 7 | 8;
  schemaVersion: 1 | 2;
} {
  const flags = env as Record<string, unknown>;
  const promptV5Flag = flags.MTB_PROMPT_V5;
  if (
    typeof promptV5Flag === "string" &&
    /^(0|false|off|no|disabled)$/i.test(promptV5Flag.trim())
  )
    return { promptVersion: MTB_PROMPT_VERSIONS.legacy, schemaVersion: 1 };
  if (flags.ANALYSIS_REPORT_V2_MTB !== "true")
    return { promptVersion: MTB_PROMPT_VERSIONS.baseline, schemaVersion: 1 };
  return {
    promptVersion:
      flags.MTB_STRUCTURED_RESULT_V1 === "true"
        ? MTB_PROMPT_VERSIONS.structured
        : flags.GROUNDED_EVIDENCE_V1_MTB === "true"
          ? MTB_PROMPT_VERSIONS.grounded
          : MTB_PROMPT_VERSIONS.enhanced,
    schemaVersion: 2,
  };
}

const text = z.string().trim().min(1).max(4000);
const nullableText = text.nullable();
const sourceRef = z
  .string()
  .max(75)
  .regex(/^(patient:(pathology|genomics)|ext:[a-z0-9][a-z0-9._-]*)$/u);
export const mtbEvidenceSchema = z
  .object({
    sourceRef,
    locator: z.string().trim().min(1).max(300),
    quote: z.string().trim().min(1).max(300).optional(),
  })
  .strict();
const evidence = z.array(mtbEvidenceSchema).max(40);
export const mtbTierSchema = z
  .object({
    system: z.enum([
      "amp_asco_cap",
      "escat",
      "oncokb",
      "lab_other",
      "unclassified",
    ]),
    level: z.string().trim().min(1).max(100).nullable(),
    basis: z.enum(["source_reported", "external_evidence", "none"]),
    rationale: text,
    evidence,
  })
  .strict();
const tumorContext = z.object({
  tumorType: nullableText,
  histology: nullableText,
  stageOrGrade: nullableText,
});
const specimen = z.object({ type: nullableText, collectionDate: nullableText });
const assay = z.object({ platform: nullableText });
const conflict = z.object({
  topic: text,
  pathologyValue: nullableText,
  genomicsValue: nullableText,
});
export const mtbExtractionSchema = z.object({
  tumorContext,
  specimen,
  assay,
  biomarkers: z.object({
    msi: nullableText,
    tmb: nullableText,
    pdl1: nullableText,
    er: nullableText,
    pr: nullableText,
    her2: nullableText,
    other: z.array(text),
  }),
  alterations: z.object({
    snvIndel: z.array(z.record(nullableText)),
    cnv: z.array(z.record(nullableText)),
    fusionRearrangement: z.array(z.record(nullableText)),
    signatures: z.array(z.record(nullableText)),
  }),
  notReportedOrNotFound: z.array(text),
  sourceGaps: z.array(text),
  factProvenance: z
    .array(
      z.object({
        fact: text,
        sourceRef: z.enum(["patient:pathology", "patient:genomics"]),
        locator: text,
      }),
    )
    .optional(),
  conflicts: z.array(conflict).optional(),
});
export type MtbExtraction = z.infer<typeof mtbExtractionSchema>;
export const mtbSummarySchema = z
  .object({
    plainLanguage: text,
    clinicianHeadline: text,
    assessmentStatus: z.enum([
      "assessed",
      "partial",
      "insufficient_evidence",
      "not_assessed",
    ]),
  })
  .strict();
export const mtbDiscussionItemSchema = z
  .object({
    id: text,
    question: text,
    alterationIds: z.array(text).max(100),
    evidence,
  })
  .strict();
export const mtbResultV1Schema = z
  .object({
    schema: z.literal("mtb-result/v1"),
    language: z.string().min(2).max(35),
    tumorContext,
    specimen,
    assay,
    summary: mtbSummarySchema,
    biomarkers: z
      .array(
        z
          .object({
            key: text,
            value: text,
            interpretation: nullableText,
            evidence,
          })
          .strict(),
      )
      .max(100),
    alterations: z
      .array(
        z
          .object({
            id: text,
            category: z.enum([
              "snv_indel",
              "cnv",
              "fusion_rearrangement",
              "signature",
            ]),
            gene: nullableText,
            alteration: text,
            hgvs: nullableText,
            vaf: nullableText,
            copyNumber: nullableText,
            classification: nullableText,
            evidence,
            tier: mtbTierSchema,
            clinicalNotes: z.array(text).max(30),
          })
          .strict(),
      )
      .max(100),
    notReported: z.array(text).max(100),
    dataGaps: z.array(text).max(100),
    conflicts: z.array(conflict).max(100),
    discussionItems: z.array(mtbDiscussionItemSchema).max(50),
    references: z
      .array(
        z
          .object({
            id: sourceRef,
            title: text,
            url: z
              .string()
              .url()
              .refine((url) => {
                const parsed = new URL(url);
                return (
                  parsed.protocol === "https:" &&
                  !parsed.username &&
                  !parsed.password &&
                  !["localhost", "127.0.0.1"].includes(parsed.hostname)
                );
              })
              .nullable(),
          })
          .strict(),
      )
      .max(100),
    limitations: z.array(text).min(1).max(30),
  })
  .strict()
  .superRefine((result, ctx) => {
    const issue = (message: string, path: (string | number)[]) =>
      ctx.addIssue({ code: z.ZodIssueCode.custom, message, path });
    const refs = new Set(result.references.map((ref) => ref.id));
    if (refs.size !== result.references.length)
      issue("Duplicate source reference", ["references"]);
    for (const ref of result.references) {
      if (ref.id.startsWith("patient:") && ref.url)
        issue("Patient sources cannot expose URLs", ["references"]);
      if (ref.id.startsWith("ext:") && !ref.url)
        issue("External sources require URLs", ["references"]);
    }
    const checkEvidence = (
      items: z.infer<typeof evidence>,
      path: (string | number)[],
    ) =>
      items.forEach((item, i) => {
        if (!refs.has(item.sourceRef))
          issue("Unknown source reference", [...path, i, "sourceRef"]);
      });
    const ids = new Set(result.alterations.map((item) => item.id));
    if (ids.size !== result.alterations.length)
      issue("Duplicate alteration ID", ["alterations"]);
    result.biomarkers.forEach((item, i) => {
      checkEvidence(item.evidence, ["biomarkers", i, "evidence"]);
    });
    result.alterations.forEach((item, i) => {
      checkEvidence(item.evidence, ["alterations", i, "evidence"]);
      checkEvidence(item.tier.evidence, ["alterations", i, "tier", "evidence"]);
      const tier = item.tier;
      if (tier.basis === "none") {
        if (
          tier.system !== "unclassified" ||
          tier.level !== null ||
          tier.evidence.length
        )
          issue("Unclassified tier must have no level or evidence", [
            "alterations",
            i,
            "tier",
          ]);
      } else {
        if (
          !tier.evidence.length ||
          tier.system === "unclassified" ||
          !tier.level
        )
          issue("A classified tier requires a system, level, and evidence", [
            "alterations",
            i,
            "tier",
          ]);
        if (
          tier.basis === "source_reported" &&
          tier.evidence.some(
            (e) => !e.quote || !e.sourceRef.startsWith("patient:"),
          )
        )
          issue("Source-reported tiers require a source quote and locator", [
            "alterations",
            i,
            "tier",
          ]);
        if (
          tier.basis === "external_evidence" &&
          tier.evidence.some((e) => !e.sourceRef.startsWith("ext:"))
        )
          issue("External tiers require external evidence", [
            "alterations",
            i,
            "tier",
          ]);
      }
    });
    result.discussionItems.forEach((item, i) => {
      checkEvidence(item.evidence, ["discussionItems", i, "evidence"]);
      if (item.alterationIds.some((id) => !ids.has(id)))
        issue("Unknown alteration ID", ["discussionItems", i, "alterationIds"]);
    });
    const clinicalText = [
      result.summary.plainLanguage,
      result.summary.clinicianHeadline,
      ...result.biomarkers.flatMap((b) => [b.value, b.interpretation ?? ""]),
      ...result.alterations.flatMap((a) => [
        a.tier.rationale,
        ...a.clinicalNotes,
      ]),
      ...result.discussionItems.map((d) => d.question),
      ...result.dataGaps,
      ...result.limitations,
    ];
    for (const value of clinicalText)
      for (const message of findClinicalDirectiveIssues(value, result.language))
        issue(message, []);
  });
export type MtbResult = z.infer<typeof mtbResultV1Schema>;
export type MtbTier = z.infer<typeof mtbTierSchema>;
export function parseMtbResult(value: unknown): MtbResult | null {
  try {
    const parsed = mtbResultV1Schema.safeParse(
      typeof value === "string" ? JSON.parse(value) : value,
    );
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
