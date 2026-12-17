import type {
  GroundedClaimV1,
  GroundedEvidenceBundleV1,
} from "@workers/shared/grounded-evidence";
import {
  type MtbExtraction,
  type MtbResult,
  type MtbTier,
  mtbResultV1Schema,
} from "~/lib/analysis-report/mtb-result";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import type { LanguageCode } from "~/lib/i18n/types";
import { bindMtbDiscussion } from "./discussion-evidence";
import {
  alterationIdentity,
  bindMtbTier,
  biomarkerIdentity,
  indexMtbSources,
  type MtbSourceProof,
  projectMtbExtraction,
  verifiedMtbClaims,
} from "./fact-evidence";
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
export function assembleMtbResult(
  input: MtbSourceProof & {
    extraction: MtbExtraction | null;
    interpretation: MtbInterpretation | null;
    claims?: GroundedClaimV1[];
    language: LanguageCode;
    groundingStatus: "verified" | "partial";
    bundle: GroundedEvidenceBundleV1 | null;
  },
): MtbResult {
  const { language } = input;
  const copy =
    getMergedDictionary(language).dashboard.molecularTumorBoard.result;
  const {
    projected: extraction,
    rows,
    evidenceFor,
  } = projectMtbExtraction(input.extraction, input, copy.gaps.provenance);
  // A removed attribute may have been repeated anywhere in free text.
  const interpretation =
    !extraction || extraction.sourceGaps.includes(copy.gaps.provenance)
      ? null
      : input.interpretation;
  const alterations = getMtbAlterations(extraction).map(
    ({ id, category, record }) => {
      const interpreted = interpretation?.alterations.find((a) => a.id === id);
      const detail = {
        id,
        category,
        gene: record.gene ?? null,
        alteration:
          record.alteration ??
          record.proteinChange ??
          record.hgvs ??
          copy.markdown.unavailable,
        hgvs: record.hgvs ?? null,
        vaf: record.vaf ?? null,
        copyNumber: record.copyNumber ?? null,
        classification: record.classification ?? null,
      };
      return {
        ...detail,
        evidence: evidenceFor(alterationIdentity(detail)),
        tier: interpreted?.tier ?? unclassifiedTier(copy.tier.unclassified),
        clinicalNotes: interpreted?.clinicalNotes ?? [],
      };
    },
  );
  const discussion = bindMtbDiscussion(
    interpretation?.discussionItems ?? [],
    alterations,
    rows,
    verifiedMtbClaims(input),
    copy.discussion.defaultQuestion,
  );
  if (discussion === null) {
    // An unverifiable quote may also have leaked into the interpretation.
    // Rebuild the report solely from its independently bound extraction.
    return assembleMtbResult({ ...input, interpretation: null });
  }
  const biomarkers = extraction
    ? Object.entries(extraction.biomarkers).flatMap(([key, value]) =>
        (Array.isArray(value) ? value : value ? [value] : []).map((value) => ({
          key,
          value,
          interpretation: null,
          evidence: evidenceFor(biomarkerIdentity(key, value)),
        })),
      )
    : [];
  const dataGaps = [...(extraction?.sourceGaps ?? [])];
  if (!interpretation) dataGaps.push(copy.summary.fallback);
  if (
    extraction &&
    !dataGaps.includes(copy.gaps.provenance) &&
    ((!alterations.length && !biomarkers.length) ||
      [...alterations, ...biomarkers].some((a) => !a.evidence.length))
  )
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
    discussionItems: discussion.length
      ? discussion
      : [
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

export function verifyMtbTierEvidence(
  result: MtbResult,
  input: MtbSourceProof & {
    groundingStatus: "verified" | "partial";
    bundle: GroundedEvidenceBundleV1 | null;
    claims?: GroundedClaimV1[];
  },
): { result: MtbResult; tierDowngrades: number } {
  const copy = getMergedDictionary(result.language as LanguageCode).dashboard
    .molecularTumorBoard.result;
  const rows = indexMtbSources(input);
  const claims = verifiedMtbClaims(input);
  let tierDowngrades = 0;
  const alterations = result.alterations.map((alteration) => {
    if (alteration.tier.basis === "none") return alteration;
    const tier = bindMtbTier(alteration, result.tumorContext, rows, claims);
    if (tier) return { ...alteration, tier };
    tierDowngrades++;
    return { ...alteration, tier: unclassifiedTier(copy.tier.unclassified) };
  });
  if (!tierDowngrades)
    return { tierDowngrades, result: { ...result, alterations } };
  // Interpretation prose has no reliable dependency graph. Regenerate all
  // potentially dependent fields rather than searching them for tier words.
  return {
    tierDowngrades,
    result: {
      ...result,
      alterations: alterations.map((a) => ({
        ...a,
        clinicalNotes: [],
        tier:
          a.tier.basis === "none"
            ? unclassifiedTier(copy.tier.unclassified)
            : {
                ...a.tier,
                rationale:
                  a.tier.basis === "source_reported"
                    ? copy.tier.sourceReported
                    : copy.tier.externalEvidence,
              },
      })),
      summary: {
        plainLanguage: copy.summary.fallback,
        clinicianHeadline: copy.summary.reviewRequired,
        assessmentStatus: "partial",
      },
      discussionItems: [
        {
          id: "review",
          question: copy.discussion.defaultQuestion,
          alterationIds: alterations.map((a) => a.id),
          evidence: [],
        },
      ],
      limitations: [copy.summary.reviewRequired, copy.limitations.sourceBound],
      dataGaps: [...result.dataGaps, copy.gaps.tierUnverified],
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
    input.extraction &&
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
