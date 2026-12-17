import { assessMtbResultQuality } from "@workers/molecular-tumor-board/quality";
import { assembleMtbResult } from "@workers/molecular-tumor-board/result-assembly";
import { buildMtbResultManifest } from "@workers/molecular-tumor-board/result-manifest";
import { describe, expect, it } from "vitest";
import { renderMtbResultMarkdown } from "~/lib/analysis-report/mtb-result-markdown";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { mtbExtraction, mtbSource } from "./fixtures/mtb-result";

function build(
  sourceDigest = mtbSource.sourceDigest,
  genomicText = "KRAS G12D\nKRAS G12C\nPR: positive",
) {
  const extraction = structuredClone(mtbExtraction);
  extraction.biomarkers = {
    ...extraction.biomarkers,
    msi: null,
    er: "positive",
    pr: "positive",
  };
  extraction.alterations.snvIndel = [
    { gene: "KRAS", alteration: "G12D" },
    { gene: "KRAS", alteration: "G12C" },
    { gene: "KRAS", alteration: "G12" },
  ];
  extraction.factProvenance = [
    {
      fact: "PR: positive",
      sourceRef: "patient:genomics",
      locator: "Untrusted locator",
    },
    {
      fact: "ER: positive",
      sourceRef: "patient:pathology",
      locator: "Untrusted locator",
    },
    {
      fact: "KRAS G12C",
      sourceRef: "patient:genomics",
      locator: "Untrusted locator",
    },
    {
      fact: "KRAS G12D",
      sourceRef: "patient:genomics",
      locator: "Untrusted locator",
    },
    {
      fact: "KRAS G12",
      sourceRef: "patient:genomics",
      locator: "Untrusted locator",
    },
    {
      fact: "KRAS",
      sourceRef: "patient:pathology",
      locator: "Untrusted locator",
    },
  ];
  return assembleMtbResult({
    language: "en",
    extraction,
    interpretation: null,
    groundingStatus: "partial",
    bundle: null,
    sourceDigest,
    sourceText: {
      "patient:pathology": "ER: positive\nKRAS",
      "patient:genomics": genomicText,
    },
  });
}

describe("MTB immutable source binding", () => {
  it("uses only exact variant rows and named biomarker rows, regardless of extraction order", async () => {
    const result = build();
    expect(
      result.alterations.map((a) => a.evidence.map((e) => e.locator)),
    ).toEqual([["L1"], ["L2"]]);
    expect(
      result.biomarkers.map((b) => b.evidence.map((e) => e.sourceRef)),
    ).toEqual([["patient:pathology"], ["patient:genomics"]]);
    expect(JSON.stringify(result)).not.toContain("Untrusted locator");
    const digest = mtbSource.sourceDigest;
    expect(result.alterations[0]?.evidence[0]?.factId).toBe(
      "fact:" + digest + ":patient:genomics:0:9",
    );
    expect(result.alterations[1]?.evidence[0]?.factId).toBe(
      "fact:" + digest + ":patient:genomics:10:19",
    );
    const manifest = await buildMtbResultManifest(result, {
      promptVersion: 8,
      generatedAt: new Date(),
      inputSnapshotIdentity: digest,
    });
    expect(manifest.keyFindings.map((f) => f.statement)).toEqual([
      "er: positive",
      "pr: positive",
      "KRAS G12D",
      "KRAS G12C",
    ]);
  });
  it("does not infer a span from a negated row, an ambiguous duplicate, or an absent revision", () => {
    const duplicate = build(
      mtbSource.sourceDigest,
      "KRAS G12C\nKRAS G12C\nNo KRAS G12D",
    );
    expect(duplicate.alterations).toEqual([]);
    const missing = build("");
    expect([...missing.alterations, ...missing.biomarkers]).toEqual([]);
    expect(
      build("b".repeat(64)).biomarkers[0]?.evidence[0]?.factId,
    ).not.toEqual(build().biomarkers[0]?.evidence[0]?.factId);
  });
});

describe("attribute-specific source spans", () => {
  function variant(text: string, vaf: string) {
    const extraction = structuredClone(mtbExtraction);
    extraction.alterations.snvIndel = [
      {
        gene: "KRAS",
        alteration: "G12D",
        vaf,
        copyNumber: "4",
        classification: "Pathogenic",
      },
      { gene: "KRAS", alteration: "G12C", vaf: "35%" },
    ];
    extraction.factProvenance?.push({
      fact: "KRAS G12C",
      locator: "unused",
      sourceRef: "patient:genomics",
    });
    return assembleMtbResult({
      ...mtbSource,
      language: "en",
      extraction,
      interpretation: null,
      groundingStatus: "partial",
      bundle: null,
      sourceText: {
        "patient:pathology": "",
        "patient:genomics": text + "\nKRAS G12C | VAF: 35%\nMSI: Stable",
      },
    });
  }

  it("retains only matching labelled attributes from the bound variant row", () => {
    const result = variant(
      "KRAS G12D | VAF: 12.0% | CN: 4 | Classification: pathogenic",
      "12%",
    );
    const [first, second] = result.alterations;
    expect(first).toMatchObject({
      vaf: "12%",
      copyNumber: "4",
      classification: "Pathogenic",
    });
    expect(first?.evidence[0]).toMatchObject({
      locator: "L1",
      verifiedAttributes: ["vaf", "copyNumber", "classification"],
    });
    expect(second?.evidence[0]).toMatchObject({
      locator: "L2",
      verifiedAttributes: ["vaf"],
    });
    expect(first?.evidence[0]?.factId).not.toBe(second?.evidence[0]?.factId);
  });
  it.each([
    "KRAS G12D",
    "KRAS G12D VAF: 12%",
    "KRAS G12D | VAF: 35%; VAF: 12%",
    "KRAS G12D | VAF: 0.35 | CN: 5 | Classification: Likely pathogenic",
  ])("does not borrow values or silently convert units: %s", (line) => {
    const result = variant(line, "35%");
    expect(result.alterations[0]).toMatchObject({
      vaf: null,
      copyNumber: null,
      classification: null,
    });
    expect(result.alterations[0]?.evidence[0]?.factId).toBeTruthy();
    expect(result.alterations[1]?.vaf).toBe("35%");
    expect(result.dataGaps.length).toBeGreaterThan(0);
  });
});

it("uses a pinned patient quote without promoting unsupported discussion prose", () => {
  const extraction = structuredClone(mtbExtraction);
  extraction.alterations.snvIndel = [{ gene: "KRAS", alteration: "G12D" }];
  const row = {
    sourceRef: "patient:genomics",
    locator: "L1",
    quote: "KRAS G12D",
  };
  const result = assembleMtbResult({
    ...mtbSource,
    sourceText: {
      "patient:pathology": "",
      "patient:genomics": "KRAS G12D\nMSI: Stable",
    },
    extraction,
    interpretation: {
      summary: {
        plainLanguage: "Summary",
        clinicianHeadline: "Review",
        assessmentStatus: "partial",
      },
      alterations: [],
      discussionItems: [
        {
          id: "test",
          question: "Unverified claim",
          alterationIds: ["snv_indel-1"],
          evidence: [row],
        },
      ],
      limitations: ["Limited"],
    },
    language: "en",
    groundingStatus: "partial",
    bundle: null,
  });
  expect(result.discussionItems[0]?.evidence).toEqual([row]);
  expect(JSON.stringify(result)).not.toContain("Unverified claim");
});

it.each([
  "No KRAS G12D",
  "KRAS G12D\nKRAS G12D",
  "KRAS G12C",
  "KRAS G12D not detected",
])(
  "quarantines rejected identities and dependent prose before all projections: %s",
  async (text) => {
    const extraction = structuredClone(mtbExtraction);
    extraction.alterations.snvIndel = [
      { gene: "KRAS", alteration: "G12D" },
      { gene: "BRAF", alteration: "V600E" },
    ];
    extraction.factProvenance?.push({
      sourceRef: "patient:genomics",
      fact: "BRAF V600E",
      locator: "L2",
    });
    extraction.biomarkers.other = ["Synthetic marker: positive"];
    const result = assembleMtbResult({
      ...mtbSource,
      sourceText: {
        "patient:pathology": "",
        "patient:genomics": text + "\nBRAF V600E",
      },
      extraction,
      language: "en",
      groundingStatus: "verified",
      bundle: null,
      interpretation: {
        summary: {
          plainLanguage: "KRAS G12D",
          clinicianHeadline: "KRAS G12D",
          assessmentStatus: "assessed",
        },
        alterations: [
          {
            id: "snv_indel-1",
            tier: {
              system: "unclassified",
              basis: "none",
              level: null,
              rationale: "KRAS G12D",
              evidence: [],
            },
            clinicalNotes: ["KRAS G12D"],
          },
        ],
        discussionItems: [],
        limitations: ["KRAS G12D"],
      },
    });
    expect(result.alterations.map((a) => a.gene)).toEqual(["BRAF"]);
    expect(result.biomarkers).toEqual([]);
    expect(result.dataGaps.length).toBeGreaterThan(0);
    expect(result.summary.assessmentStatus).toBe("partial");
    expect(assessMtbResultQuality(result).isValid).toBe(true);
    const manifest = await buildMtbResultManifest(result, {
      promptVersion: 8,
      generatedAt: new Date(),
      inputSnapshotIdentity: mtbSource.sourceDigest,
    });
    const markdown = renderMtbResultMarkdown(
      result,
      getMergedDictionary("en").dashboard.molecularTumorBoard.result,
    );
    for (const output of [
      JSON.stringify(result),
      JSON.stringify(manifest),
      markdown,
    ]) {
      expect(output).toContain("BRAF");
      expect(output).not.toMatch(/KRAS|Synthetic marker|Stable/u);
    }
    result.alterations[0]!.evidence = [];
    expect(assessMtbResultQuality(result).isValid).toBe(false);
  },
);
