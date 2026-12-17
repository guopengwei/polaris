import { assembleMtbResult } from "@workers/molecular-tumor-board/result-assembly";
import { buildMtbResultManifest } from "@workers/molecular-tumor-board/result-manifest";
import { describe, expect, it } from "vitest";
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
    ).toEqual([["L1"], ["L2"], []]);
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
    for (const a of duplicate.alterations) expect(a.evidence).toEqual([]);
    const missing = build("");
    for (const a of [...missing.alterations, ...missing.biomarkers])
      expect(a.evidence).toEqual([]);
    expect(
      build("b".repeat(64)).biomarkers[0]?.evidence[0]?.factId,
    ).not.toEqual(build().biomarkers[0]?.evidence[0]?.factId);
  });
});
