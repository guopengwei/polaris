import { assembleMtbResult } from "@workers/molecular-tumor-board/result-assembly";
import type {
  MtbExtraction,
  MtbResult,
} from "~/lib/analysis-report/mtb-result";
export const mtbExtraction: MtbExtraction = {
  tumorContext: {
    tumorType: "Adenocarcinoma",
    histology: null,
    stageOrGrade: "II",
  },
  specimen: { type: "Tissue", collectionDate: null },
  assay: { platform: "NGS" },
  biomarkers: {
    msi: "Stable",
    tmb: null,
    pdl1: null,
    er: null,
    pr: null,
    her2: null,
    other: [],
  },
  alterations: {
    snvIndel: [
      { gene: "KRAS", alteration: "G12D", classification: "Pathogenic" },
    ],
    cnv: [],
    fusionRearrangement: [],
    signatures: [],
  },
  notReportedOrNotFound: ["PD-L1"],
  sourceGaps: [],
  conflicts: [],
  factProvenance: [
    { fact: "KRAS G12D", sourceRef: "patient:genomics", locator: "Variants" },
    {
      fact: "MSI: Stable",
      sourceRef: "patient:genomics",
      locator: "Biomarkers",
    },
  ],
};
export const mtbSource = {
  sourceDigest: "a".repeat(64),
  sourceText: {
    "patient:pathology": "Adenocarcinoma",
    "patient:genomics": "KRAS G12D — AMP/ASCO/CAP Tier II\nMSI: Stable",
  },
};
export function mtbResultFixture(sourceText = mtbSource.sourceText): MtbResult {
  return assembleMtbResult({
    sourceDigest: mtbSource.sourceDigest,
    sourceText,
    extraction: structuredClone(mtbExtraction),
    interpretation: null,
    language: "en",
    groundingStatus: "partial",
    bundle: null,
  });
}
