import { verifyMtbTierEvidence } from "@workers/molecular-tumor-board/result-assembly";
import { describe, expect, it } from "vitest";
import { mtbResultFixture } from "./fixtures/mtb-result";

describe("MTB tier verification", () => {
  const sourceText = {
    "patient:pathology": "Adenocarcinoma",
    "patient:genomics": "KRAS G12D — AMP/ASCO/CAP Tier II",
  };
  const options = {
    sourceText,
    groundingStatus: "partial" as const,
    bundle: null,
  };
  function reported(quote: string) {
    const r = mtbResultFixture();
    r.alterations[0]!.tier = {
      system: "amp_asco_cap",
      level: "II",
      basis: "source_reported",
      rationale: "Reported by the assay",
      evidence: [{ sourceRef: "patient:genomics", locator: "Variants", quote }],
    };
    return r;
  }
  it("keeps a real source tier without converting systems", () => {
    const { result, tierDowngrades } = verifyMtbTierEvidence(
      reported(sourceText["patient:genomics"]),
      options,
    );
    expect(tierDowngrades).toBe(0);
    expect(result.alterations[0]!.tier.system).toBe("amp_asco_cap");
  });
  it("downgrades fabricated quotes and records a gap", () => {
    const before = reported("KRAS G12D tier I");
    const { result, tierDowngrades } = verifyMtbTierEvidence(before, options);
    expect(tierDowngrades).toBe(1);
    expect(result.alterations[0]!.tier.system).toBe("unclassified");
    expect(result.dataGaps.length).toBeGreaterThan(before.dataGaps.length);
  });
  it("normalizes OCR hyphenation, case, and whitespace", () => {
    const { tierDowngrades } = verifyMtbTierEvidence(
      reported("KRAS G12D - AMP/ASCO/CAP Tier II"),
      {
        ...options,
        sourceText: {
          ...sourceText,
          "patient:genomics": "kras G12D – AMP/ASCO/CAP Ti-\ner   II",
        },
      },
    );
    expect(tierDowngrades).toBe(0);
  });
  it("checks the cited source, not a different report", () => {
    const r = reported(sourceText["patient:genomics"]);
    r.alterations[0]!.tier.evidence[0]!.sourceRef = "patient:pathology";
    expect(verifyMtbTierEvidence(r, options).tierDowngrades).toBe(1);
  });
  it("accepts external tiers only with verified grounding and resolved bundle references", () => {
    const r = reported("source quote");
    r.alterations[0]!.tier.basis = "external_evidence";
    r.alterations[0]!.tier.evidence = [
      { sourceRef: "ext:study", locator: "Results" },
    ];
    const bundle = {
      schemaVersion: 1 as const,
      queries: [],
      spans: [],
      sources: [
        {
          id: "external:study" as const,
          title: "Study",
          url: "https://example.org/study",
        },
      ],
      counts: { searchCalls: 1, queryCount: 1, spanCount: 1, sourceCount: 1 },
    };
    expect(
      verifyMtbTierEvidence(r, { ...options, bundle }).tierDowngrades,
    ).toBe(1);
    expect(
      verifyMtbTierEvidence(r, {
        ...options,
        bundle,
        groundingStatus: "verified",
      }).tierDowngrades,
    ).toBe(0);
    expect(
      verifyMtbTierEvidence(r, { ...options, groundingStatus: "verified" })
        .tierDowngrades,
    ).toBe(1);
  });
});
