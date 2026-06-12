import { describe, expect, it, vi } from "vitest";
import {
  generateDeepSearchReport,
  runDeepSearchRound,
} from "../workers/deep-search/gemini-grounding";
import {
  buildCitationDirectory,
  buildRoundScopedSourceId,
  resolveRoundSequence,
} from "../workers/deep-search/index";

describe("deep search citations", () => {
  it("scopes source IDs per round to avoid cross-round citation mismatches", () => {
    const directory = buildCitationDirectory([
      {
        roundNumber: 1,
        intent: "broad",
        queryUsed: "q1",
        summary: "round 1 summary",
        keyFindings: [],
        recommendations: [],
        sources: [
          {
            id: "s1",
            title: "Source A",
            url: "https://example.com/a",
          },
        ],
        rawResponse: null,
      },
      {
        roundNumber: 2,
        intent: "deep_dive",
        queryUsed: "q2",
        summary: "round 2 summary",
        keyFindings: [],
        recommendations: [],
        sources: [
          {
            id: "s1",
            title: "Source B",
            url: "https://example.com/b",
          },
        ],
        rawResponse: null,
      },
    ]);

    expect(directory.sourceIdToKey.get(buildRoundScopedSourceId(1, "s1"))).toBe(
      "[1]",
    );
    expect(directory.sourceIdToKey.get(buildRoundScopedSourceId(2, "s1"))).toBe(
      "[2]",
    );
  });

  it("deduplicates identical sources across rounds while keeping round-scoped source keys", () => {
    const directory = buildCitationDirectory([
      {
        roundNumber: 1,
        intent: "broad",
        queryUsed: "q1",
        summary: "round 1 summary",
        keyFindings: [],
        recommendations: [],
        sources: [
          {
            id: "s1",
            title: "Same Source",
            url: "https://example.com/same",
          },
        ],
        rawResponse: null,
      },
      {
        roundNumber: 2,
        intent: "deep_dive",
        queryUsed: "q2",
        summary: "round 2 summary",
        keyFindings: [],
        recommendations: [],
        sources: [
          {
            id: "s1",
            title: "Same Source (duplicate title)",
            url: "https://example.com/same",
          },
        ],
        rawResponse: null,
      },
    ]);

    const round1Key = directory.sourceIdToKey.get(
      buildRoundScopedSourceId(1, "s1"),
    );
    const round2Key = directory.sourceIdToKey.get(
      buildRoundScopedSourceId(2, "s1"),
    );

    expect(round1Key).toBe("[1]");
    expect(round2Key).toBe("[1]");
    expect(directory.citations).toHaveLength(1);
  });

  it("includes guideline context in grounded round prompts", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        queryUsed: "EGFR NSCLC osimertinib resistance",
        roundSummary: "Focused evidence summary.",
        keyFindings: [],
        recommendations: [],
        sources: [],
      }),
    });

    await runDeepSearchRound(
      {
        google: {
          models: { generateContent },
        } as never,
      },
      {
        roundNumber: 1,
        intent: "deep_dive",
        userQuery: "What next?",
        patientContext: "EGFR-mutated NSCLC after osimertinib.",
        guidelineSeed: "guideline-supported treatment path",
      },
    );

    const prompt = generateContent.mock.calls[0]?.[0]?.contents as string;
    expect(prompt).toContain("Existing Guideline Analysis:");
    expect(prompt).toContain("guideline-supported treatment path");
  });

  it("includes guideline context in final report prompts", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: "## Executive Summary\nGuideline-seeded report.",
    });

    await generateDeepSearchReport(
      {
        google: {
          models: { generateContent },
        } as never,
      },
      {
        userQuery: "What next?",
        patientContext: "EGFR-mutated NSCLC after osimertinib.",
        guidelineSeed: "guideline-supported treatment path",
        rounds: [],
        citations: [],
      },
    );

    const prompt = generateContent.mock.calls[0]?.[0]?.contents?.[0]?.parts?.[0]
      ?.text as string;
    expect(prompt).toContain("Existing Guideline Analysis:");
    expect(prompt).toContain("guideline-supported treatment path");
  });

  it("downshifts the broad round when guideline context exists", () => {
    expect(resolveRoundSequence(false)).toEqual([
      "broad",
      "deep_dive",
      "validation",
    ]);
    expect(resolveRoundSequence(false, 1)).toEqual(["broad"]);
    expect(resolveRoundSequence(true)).toEqual(["deep_dive", "validation"]);
    expect(resolveRoundSequence(true, 1)).toEqual(["deep_dive", "validation"]);
  });
});
