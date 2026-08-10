import { describe, expect, it, vi } from "vitest";

import {
  CLINICAL_SOURCE_AUTHORITY_POLICY_VERSION,
  evaluateClinicalSourceAuthority,
  runDeepSearchRound,
} from "../workers/deep-search/gemini-grounding";

describe("deep-search clinical source authority policy", () => {
  it.each([
    [
      "https://pubmed.ncbi.nlm.nih.gov/12345678/#abstract",
      "tier_1_authoritative",
    ],
    ["https://www.nejm.org/doi/full/10.1056/example", "tier_2_peer_reviewed"],
    [
      "https://www.mayoclinic.org/diseases-conditions/cancer",
      "tier_3_clinical_reference",
    ],
  ] as const)("accepts and tiers trusted HTTPS source %s", (url, tier) => {
    const decision = evaluateClinicalSourceAuthority(url);

    expect(decision).toMatchObject({
      accepted: true,
      authorityTier: tier,
    });
    if (decision.accepted) {
      expect(decision.normalizedUrl).not.toContain("#");
    }
  });

  it.each([
    ["http://pubmed.ncbi.nlm.nih.gov/123", "https_required"],
    ["https://user:password@nih.gov/article", "credentials_not_allowed"],
    ["https://nih.gov:8443/article", "nonstandard_port"],
    ["https://nih.gov.attacker.example/article", "untrusted_domain"],
    [
      "https://vertexaisearch.cloud.google.com/grounding-api-redirect/opaque",
      "untrusted_domain",
    ],
    ["not a URL", "invalid_url"],
  ] as const)("rejects unacceptable source %s", (url, reason) => {
    expect(evaluateClinicalSourceAuthority(url)).toEqual({
      accepted: false,
      reason,
    });
  });

  it("uses only authoritative provider chunks to assess grounded claims", async () => {
    const summary = "A grounded source reported a study result.";
    const finding = "The study reported a result in the described population.";
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        queryUsed: "oncology study result",
        roundSummary: summary,
        keyFindings: [{ statement: finding }],
        recommendations: [],
      }),
      candidates: [
        {
          groundingMetadata: {
            groundingChunks: [
              {
                web: {
                  title: "Untrusted blog",
                  uri: "https://attacker.example/medical-claims",
                },
              },
              {
                web: {
                  title: "PubMed record",
                  uri: "https://pubmed.ncbi.nlm.nih.gov/12345678/",
                },
              },
            ],
            groundingSupports: [
              {
                segment: { text: summary },
                groundingChunkIndices: [0, 1],
              },
              {
                segment: { text: finding },
                groundingChunkIndices: [0, 1],
              },
            ],
          },
        },
      ],
    });

    const result = await runDeepSearchRound(
      { google: { models: { generateContent } } as never },
      { roundNumber: 1, intent: "broad", userQuery: "What evidence exists?" },
      { record: vi.fn() } as never,
    );

    expect(result.assessmentStatus).toBe("assessed");
    expect(result.summarySourceIds).toEqual(["g2"]);
    expect(result.keyFindings[0]?.sourceIds).toEqual(["g2"]);
    expect(result.sources).toEqual([
      expect.objectContaining({
        id: "g2",
        authorityTier: "tier_1_authoritative",
        authorityPolicyVersion: CLINICAL_SOURCE_AUTHORITY_POLICY_VERSION,
        url: "https://pubmed.ncbi.nlm.nih.gov/12345678/",
      }),
    ]);
  });

  it("marks claims insufficient when grounding points only to unacceptable sources", async () => {
    const summary = "An unsupported source reported a clinical result.";
    const finding = "An unsupported clinical claim.";
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        queryUsed: "untrusted clinical claim",
        roundSummary: summary,
        keyFindings: [{ statement: finding }],
        recommendations: [],
      }),
      candidates: [
        {
          groundingMetadata: {
            groundingChunks: [
              {
                web: {
                  title: "Untrusted result",
                  uri: "https://attacker.example/claim",
                },
              },
            ],
            groundingSupports: [
              {
                segment: { text: summary },
                groundingChunkIndices: [0],
              },
              {
                segment: { text: finding },
                groundingChunkIndices: [0],
              },
            ],
          },
        },
      ],
    });

    const result = await runDeepSearchRound(
      { google: { models: { generateContent } } as never },
      { roundNumber: 1, intent: "validation", userQuery: "Verify this claim" },
      { record: vi.fn() } as never,
    );

    expect(result.sources).toEqual([]);
    expect(result.summarySourceIds).toEqual([]);
    expect(result.assessmentStatus).toBe("insufficient_evidence");
    expect(result.summary).toContain("Not assessed");
    expect(result.keyFindings[0]).toMatchObject({
      statement: expect.stringContaining("Not assessed"),
      sourceIds: [],
      assessmentStatus: "insufficient_evidence",
    });
  });
});
