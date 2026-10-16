import type { GroundedEvidenceBundleV1 } from "@workers/shared/grounded-evidence";
import {
  type MtbExtraction,
  type MtbResult,
  type MtbTier,
  mtbResultV1Schema,
} from "~/lib/analysis-report/mtb-result";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";
import type { MtbInterpretation } from "./interpretation";

export function unclassifiedTier(rationale: string): MtbTier {
  return {
    system: "unclassified",
    level: null,
    basis: "none",
    rationale,
    evidence: [],
  };
}
export function getMtbAlterations(extraction: MtbExtraction | null) {
  const categories = {
    snvIndel: "snv_indel",
    cnv: "cnv",
    fusionRearrangement: "fusion_rearrangement",
    signatures: "signature",
  } as const;
  return Object.entries(categories).flatMap(([key, category]) =>
    (extraction?.alterations[key as keyof typeof categories] ?? []).map(
      (record, i) => ({ id: `${category}-${i + 1}`, category, record }),
    ),
  );
}
export function assembleMtbResult(input: {
  extraction: MtbExtraction | null;
  interpretation: MtbInterpretation | null;
  language: LanguageCode;
  groundingStatus: "verified" | "partial";
  bundle: GroundedEvidenceBundleV1 | null;
}): MtbResult {
  const { extraction, interpretation, language } = input;
  const copy =
    getMergedDictionary(language).dashboard.molecularTumorBoard.result;
  const evidenceFor = (value: string) =>
    (extraction?.factProvenance ?? [])
      .filter((p) =>
        p.fact.toLocaleLowerCase().includes(value.toLocaleLowerCase()),
      )
      .map(({ sourceRef, locator }) => ({ sourceRef, locator }));
  const alterations = getMtbAlterations(extraction).map(
    ({ id, category, record }) => {
      const interpreted = interpretation?.alterations.find((a) => a.id === id);
      return {
        id,
        category,
        gene: record.gene ?? null,
        alteration:
          record.alteration ??
          record.proteinChange ??
          record.hgvs ??
          (Object.values(record).filter(Boolean).join(" ") ||
            copy.markdown.unavailable),
        hgvs: record.hgvs ?? null,
        vaf: record.vaf ?? null,
        copyNumber: record.copyNumber ?? null,
        classification: record.classification ?? null,
        evidence: evidenceFor(record.gene ?? record.alteration ?? "\u0000"),
        tier: interpreted?.tier ?? unclassifiedTier(copy.tier.unclassified),
        clinicalNotes: interpreted?.clinicalNotes ?? [],
      };
    },
  );
  const biomarkers = extraction
    ? Object.entries(extraction.biomarkers).flatMap(([key, value]) =>
        (Array.isArray(value) ? value : value ? [value] : []).map((value) => ({
          key,
          value,
          interpretation: null,
          evidence: evidenceFor(value),
        })),
      )
    : [];
  const dataGaps = [...(extraction?.sourceGaps ?? [])];
  if (!interpretation) dataGaps.push(copy.summary.fallback);
  if ([...alterations, ...biomarkers].some((a) => !a.evidence.length))
    dataGaps.push(copy.gaps.provenance);
  return {
    schema: "mtb-result/v1",
    language,
    tumorContext: extraction?.tumorContext ?? {
      tumorType: null,
      histology: null,
      stageOrGrade: null,
    },
    specimen: extraction?.specimen ?? { type: null, collectionDate: null },
    assay: extraction?.assay ?? { platform: null },
    summary: {
      plainLanguage:
        interpretation?.summary.plainLanguage ?? copy.summary.fallback,
      clinicianHeadline:
        interpretation?.summary.clinicianHeadline ??
        (Object.values(extraction?.tumorContext ?? {})
          .filter(Boolean)
          .join(" · ") ||
          copy.summary.reviewRequired),
      assessmentStatus: !extraction
        ? "insufficient_evidence"
        : !interpretation ||
            input.groundingStatus !== "verified" ||
            dataGaps.length ||
            extraction.conflicts?.length
          ? "partial"
          : interpretation.summary.assessmentStatus,
    },
    biomarkers,
    alterations,
    notReported: extraction?.notReportedOrNotFound ?? [],
    dataGaps,
    conflicts: extraction?.conflicts ?? [],
    discussionItems: interpretation?.discussionItems ?? [
      {
        id: "review",
        question: copy.discussion.defaultQuestion,
        alterationIds: alterations.map((a) => a.id),
        evidence: [],
      },
    ],
    references: [
      { id: "patient:pathology", title: copy.references.pathology, url: null },
      { id: "patient:genomics", title: copy.references.genomics, url: null },
      ...(input.groundingStatus === "verified"
        ? (input.bundle?.sources ?? [])
        : []
      ).map((s) => ({
        id: s.id.replace(/^external:/, "ext:"),
        title: s.title,
        url: s.url,
      })),
    ],
    limitations: [
      ...new Set([
        copy.summary.reviewRequired,
        ...(interpretation?.limitations ?? [copy.limitations.sourceBound]),
      ]),
    ],
  };
}

function normalizeQuote(text: string): string {
  return text
    .normalize("NFKC")
    .replace(/\u00ad/g, "")
    .replace(/[-‐‑‒–—]\s*\r?\n\s*/g, "")
    .replace(/[-‐‑‒–—]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase();
}
export function verifyMtbTierEvidence(
  result: MtbResult,
  input: {
    sourceText: { "patient:pathology": string; "patient:genomics": string };
    groundingStatus: "verified" | "partial";
    bundle: GroundedEvidenceBundleV1 | null;
  },
): { result: MtbResult; tierDowngrades: number } {
  const copy = getMergedDictionary(result.language as LanguageCode).dashboard
    .molecularTumorBoard.result;
  const externalRefs = new Set(
    input.bundle?.sources.map((s) => s.id.replace(/^external:/, "ext:")) ?? [],
  );
  let tierDowngrades = 0;
  const alterations = result.alterations.map((alteration) => {
    const tier = alteration.tier;
    if (tier.basis === "none") return alteration;
    const verified =
      tier.evidence.length > 0 &&
      tier.evidence.every((e) => {
        if (tier.basis === "external_evidence")
          return (
            input.groundingStatus === "verified" &&
            externalRefs.has(e.sourceRef)
          );
        const source =
          input.sourceText[e.sourceRef as keyof typeof input.sourceText];
        return Boolean(
          source &&
            e.locator.trim() &&
            e.quote &&
            normalizeQuote(e.quote).length &&
            normalizeQuote(source).includes(normalizeQuote(e.quote)),
        );
      });
    if (verified) return alteration;
    tierDowngrades++;
    return { ...alteration, tier: unclassifiedTier(copy.tier.unclassified) };
  });
  return {
    tierDowngrades,
    result: {
      ...result,
      alterations,
      summary: {
        ...result.summary,
        assessmentStatus: tierDowngrades
          ? "partial"
          : result.summary.assessmentStatus,
      },
      dataGaps: tierDowngrades
        ? [...result.dataGaps, copy.gaps.tierUnverified]
        : result.dataGaps,
    },
  };
}

export function finalizeMtbResult(
  input: Parameters<typeof assembleMtbResult>[0] &
    Parameters<typeof verifyMtbTierEvidence>[1],
) {
  const expectedIds = getMtbAlterations(input.extraction).map((a) => a.id);
  const providedIds = input.interpretation?.alterations.map((a) => a.id) ?? [];
  const interpretation =
    expectedIds.length === providedIds.length &&
    expectedIds.every((id) => providedIds.filter((p) => p === id).length === 1)
      ? input.interpretation
      : null;
  let verified = verifyMtbTierEvidence(
    assembleMtbResult({ ...input, interpretation }),
    input,
  );
  const tierDowngrades = verified.tierDowngrades;
  if (!mtbResultV1Schema.safeParse(verified.result).success) {
    verified = verifyMtbTierEvidence(
      assembleMtbResult({ ...input, interpretation: null }),
      input,
    );
  }
  return {
    result: mtbResultV1Schema.parse(verified.result),
    tierDowngrades,
  };
}
