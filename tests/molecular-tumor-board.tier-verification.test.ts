import { verifyMtbTierEvidence } from "@workers/molecular-tumor-board/result-assembly";
import {
  buildGroundedEvidenceBundle,
  type GroundedClaimV1,
} from "@workers/shared/grounded-evidence";
import { describe, expect, it } from "vitest";
import { mtbResultFixture, mtbSource } from "./fixtures/mtb-result";

describe("MTB tier verification", () => {
  const sourceText = {
    "patient:pathology": "Adenocarcinoma",
    "patient:genomics": "KRAS G12D — AMP/ASCO/CAP Tier II",
  };
  const options = {
    sourceText,
    sourceDigest: mtbSource.sourceDigest,
    groundingStatus: "partial" as const,
    bundle: null,
  };
  function reported(quote: string, raw = sourceText) {
    const r = mtbResultFixture(raw);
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
    const raw = {
      ...sourceText,
      "patient:genomics": "kras G12D – AMP/ASCO/CAP Ti-\ner   II",
    };
    const { tierDowngrades } = verifyMtbTierEvidence(
      reported("KRAS G12D - AMP/ASCO/CAP Tier II", raw),
      { ...options, sourceText: raw },
    );
    expect(tierDowngrades).toBe(0);
  });
  it("checks the cited source, not a different report", () => {
    const r = reported(sourceText["patient:genomics"]);
    r.alterations[0]!.tier.evidence[0]!.sourceRef = "patient:pathology";
    expect(verifyMtbTierEvidence(r, options).tierDowngrades).toBe(1);
  });
  it("requires a bound claim even when a source is registered", () => {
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
    ).toBe(1);
    expect(
      verifyMtbTierEvidence(r, { ...options, groundingStatus: "verified" })
        .tierDowngrades,
    ).toBe(1);
  });

  it.each(["level", "variant", "system", "revision"])(
    "rejects an authentic quote from the wrong %s",
    (mismatch) => {
      const r = reported(sourceText["patient:genomics"]);
      const a = r.alterations[0]!;
      if (mismatch === "level") a.tier.level = "I";
      if (mismatch === "variant") a.alteration = "G12C";
      if (mismatch === "system") a.tier.system = "escat";
      const sourceDigest =
        mismatch === "revision" ? "b".repeat(64) : options.sourceDigest;
      expect(
        verifyMtbTierEvidence(r, { ...options, sourceDigest }).tierDowngrades,
      ).toBe(1);
    },
  );
  it("binds a single verified claim to the exact tumor context, fact, system, level, claim and source IDs", () => {
    const text = "Adenocarcinoma | II | KRAS G12D — AMP/ASCO/CAP Tier II";
    const bundle = buildGroundedEvidenceBundle({
      status: "completed",
      outputs: [
        { type: "google_search_call", arguments: { queries: ["test"] } },
        {
          type: "text",
          text,
          annotations: [
            {
              type: "url_citation",
              title: "Test",
              url: "https://example.org/study",
              start_index: 0,
              end_index: new TextEncoder().encode(text).length,
            },
          ],
        },
      ],
    });
    const span = bundle.spans[0]!;
    const claim: GroundedClaimV1 = {
      id: "claim:1",
      statement: text,
      citedText: text,
      spanRefs: [span.id],
      sourceRefs: span.sourceRefs,
      topic: "guideline",
    };
    const proof = {
      ...options,
      bundle,
      claims: [claim],
      groundingStatus: "verified" as const,
    };
    const result = reported(text);
    const tier = result.alterations[0]!.tier;
    tier.basis = "external_evidence";
    tier.evidence = [
      {
        sourceRef: span.sourceRefs[0]!.replace(/^external:/u, "ext:"),
        locator: claim.id,
      },
    ];
    expect(verifyMtbTierEvidence(result, proof).tierDowngrades).toBe(0);
    for (const mismatch of [
      "tumorType",
      "stageOrGrade",
      "histology",
    ] as const) {
      const incorrect = structuredClone(result);
      incorrect.tumorContext[mismatch] = "Other";
      expect(verifyMtbTierEvidence(incorrect, proof).tierDowngrades).toBe(1);
    }
    tier.evidence[0]!.locator = "claim:2";
    expect(verifyMtbTierEvidence(result, proof).tierDowngrades).toBe(1);
    tier.evidence[0]!.locator = claim.id;
    tier.evidence[0]!.sourceRef = "ext:other";
    expect(verifyMtbTierEvidence(result, proof).tierDowngrades).toBe(1);
  });
});
