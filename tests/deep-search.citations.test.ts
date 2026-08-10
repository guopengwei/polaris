import { describe, expect, it, vi } from "vitest";
import {
  type DeepSearchRoundResult,
  generateDeepSearchReport,
  runDeepSearchRound,
} from "../workers/deep-search/gemini-grounding";
import {
  buildCitationDirectory,
  buildRoundScopedSourceId,
  resolveRoundSequence,
  validateDeepSearchReportCitations,
} from "../workers/deep-search/index";

function createMetricSpy() {
  const record = vi.fn();
  return {
    record,
    metrics: {
      httpRequest: vi.fn(),
      queueJob: vi.fn(),
      record,
    } as never,
  };
}

function groundedRound(input: {
  roundNumber: number;
  intent: DeepSearchRoundResult["intent"];
  title: string;
  url: string;
  providerChunkIndex?: number;
}): DeepSearchRoundResult {
  return {
    roundNumber: input.roundNumber,
    intent: input.intent,
    queryUsed: `q${input.roundNumber}`,
    summary: `round ${input.roundNumber} summary`,
    summarySourceIds: [],
    assessmentStatus: "assessed",
    keyFindings: [],
    recommendations: [],
    sources: [
      {
        id: "g1",
        title: input.title,
        url: input.url,
        provenance: "provider_grounding",
        providerChunkIndex: input.providerChunkIndex ?? 0,
        authorityTier: "tier_1_authoritative",
        authorityPolicyVersion: "2026-08-09",
      },
    ],
    rawResponse: null,
  };
}

describe("deep search citations", () => {
  it("scopes source IDs per round to avoid cross-round citation mismatches", () => {
    const directory = buildCitationDirectory([
      groundedRound({
        roundNumber: 1,
        intent: "broad",
        title: "Source A",
        url: "https://pubmed.ncbi.nlm.nih.gov/11111111/",
      }),
      groundedRound({
        roundNumber: 2,
        intent: "deep_dive",
        title: "Source B",
        url: "https://pubmed.ncbi.nlm.nih.gov/22222222/",
      }),
    ]);

    expect(directory.sourceIdToKey.get(buildRoundScopedSourceId(1, "g1"))).toBe(
      "[1]",
    );
    expect(directory.sourceIdToKey.get(buildRoundScopedSourceId(2, "g1"))).toBe(
      "[2]",
    );
  });

  it("deduplicates identical sources across rounds while keeping round-scoped source keys", () => {
    const directory = buildCitationDirectory([
      groundedRound({
        roundNumber: 1,
        intent: "broad",
        title: "Same Source",
        url: "https://pubmed.ncbi.nlm.nih.gov/33333333/",
      }),
      groundedRound({
        roundNumber: 2,
        intent: "deep_dive",
        title: "Same Source (duplicate title)",
        url: "https://pubmed.ncbi.nlm.nih.gov/33333333/",
      }),
    ]);

    const round1Key = directory.sourceIdToKey.get(
      buildRoundScopedSourceId(1, "g1"),
    );
    const round2Key = directory.sourceIdToKey.get(
      buildRoundScopedSourceId(2, "g1"),
    );

    expect(round1Key).toBe("[1]");
    expect(round2Key).toBe("[1]");
    expect(directory.citations).toHaveLength(1);
  });

  it("derives citations from provider metadata and ignores model-authored URLs", async () => {
    const { metrics, record } = createMetricSpy();
    const summary = "A grounded search found one potentially relevant study.";
    const statement =
      "The study reported an outcome in a biomarker-defined population.";
    const unsupportedAction =
      "Start the study regimen immediately at a model-authored dose.";
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        queryUsed: "biomarker study outcome",
        roundSummary: summary,
        keyFindings: [{ statement, sourceIds: ["s1"] }],
        recommendations: [{ action: unsupportedAction, sourceIds: ["s1"] }],
        sources: [
          {
            id: "s1",
            title: "Fabricated model source",
            url: "https://attacker.example/fabricated",
          },
        ],
      }),
      usageMetadata: {
        promptTokenCount: 11,
        candidatesTokenCount: 7,
        totalTokenCount: 18,
      },
      candidates: [
        {
          groundingMetadata: {
            groundingChunks: [
              {
                web: {
                  title: "Provider source",
                  uri: "https://pubmed.ncbi.nlm.nih.gov/12345678/",
                },
              },
            ],
            groundingSupports: [
              {
                segment: { text: summary },
                groundingChunkIndices: [0],
              },
              {
                segment: { text: statement },
                groundingChunkIndices: [0],
              },
            ],
          },
        },
      ],
    });

    const result = await runDeepSearchRound(
      {
        google: { models: { generateContent } } as never,
      },
      {
        roundNumber: 1,
        intent: "broad",
        userQuery: "What evidence exists?",
      },
      metrics,
    );

    expect(record).toHaveBeenCalledOnce();
    expect(record).toHaveBeenCalledWith(
      "llm.usage",
      expect.objectContaining({
        dims: expect.objectContaining({
          provider: "google",
          feature: "deep-search-round",
          status: "succeeded",
        }),
        values: expect.objectContaining({
          requestTokens: 11,
          responseTokens: 7,
          totalTokens: 18,
          callCount: 1,
        }),
      }),
    );
    const usage = record.mock.calls[0]?.[1] as Record<string, unknown>;
    expect(usage).not.toHaveProperty("requestId");
    expect(usage).not.toHaveProperty("traceId");
    expect(usage).not.toHaveProperty("error");
    expect(JSON.stringify(record.mock.calls)).not.toContain(
      "What evidence exists?",
    );

    expect(result.sources).toEqual([
      expect.objectContaining({
        id: "g1",
        title: "Provider source",
        url: "https://pubmed.ncbi.nlm.nih.gov/12345678/",
        provenance: "provider_grounding",
        providerChunkIndex: 0,
      }),
    ]);
    expect(result.sources.map((source) => source.url)).not.toContain(
      "https://attacker.example/fabricated",
    );
    expect(result.keyFindings[0]).toMatchObject({
      sourceIds: ["g1"],
      assessmentStatus: "assessed",
    });
    expect(result.recommendations[0]).toMatchObject({
      sourceIds: [],
      assessmentStatus: "insufficient_evidence",
    });
    expect(result.summarySourceIds).toEqual(["g1"]);
    expect(result.assessmentStatus).toBe("assessed");
  });

  it("marks model claims insufficient when provider grounding metadata is absent", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        queryUsed: "unverified model answer",
        roundSummary: "The model claims a result.",
        keyFindings: [
          {
            statement: "An unsupported clinical claim.",
            sourceIds: ["s1"],
          },
        ],
        recommendations: [
          { action: "An unsupported treatment directive.", sourceIds: ["s1"] },
        ],
        sources: [
          {
            id: "s1",
            title: "Model-only source",
            url: "https://example.com/model-only",
          },
        ],
      }),
    });

    const result = await runDeepSearchRound(
      {
        google: { models: { generateContent } } as never,
      },
      { roundNumber: 1, intent: "broad", userQuery: "What next?" },
      createMetricSpy().metrics,
    );

    expect(result.sources).toEqual([]);
    expect(result.summary).toContain("Not assessed");
    expect(result.assessmentStatus).toBe("insufficient_evidence");
    expect(result.keyFindings[0]?.assessmentStatus).toBe(
      "insufficient_evidence",
    );
    expect(result.keyFindings[0]?.statement).toContain("Not assessed");
    expect(result.recommendations[0]?.assessmentStatus).toBe(
      "insufficient_evidence",
    );
    expect(result.recommendations[0]?.action).toContain("Not assessed");
  });

  it("rejects sources without trusted provider provenance at persistence boundary", () => {
    const forged = groundedRound({
      roundNumber: 1,
      intent: "broad",
      title: "Model source",
      url: "https://example.com/model-source",
    });
    forged.sources = [
      {
        id: "s1",
        title: "Model source",
        url: "https://example.com/model-source",
      } as never,
    ];

    const directory = buildCitationDirectory([forged]);

    expect(directory.citations).toEqual([]);
    expect(directory.sourceIdToKey.size).toBe(0);
  });

  it("fails final reports closed on unknown citations, uncited claims, and URLs", () => {
    const evidenceByCitationKey = new Map([
      [
        "[1]",
        [
          "A supported summary",
          "A supported finding",
          "A supported trial",
          "Ask the treating team about the cited evidence",
        ],
      ],
    ]);
    const validReport = [
      "## Executive Summary",
      "A supported summary [1]",
      "## Treatment Options",
      "Not assessed — insufficient verified evidence.",
      "## Clinical Evidence",
      "A supported finding [1]",
      "## Case Studies & Trials",
      "A supported trial [1]",
      "## Recommendations",
      "Ask the treating team about the cited evidence [1]",
    ].join("\n");

    expect(
      validateDeepSearchReportCitations(validReport, evidenceByCitationKey),
    ).toBe(true);
    for (const unsafeEvidence of [
      "Start pembrolizumab now",
      "Increase the dose immediately",
      "Pembrolizumab 200 mg every three weeks",
    ]) {
      const unsafeReport = validReport.replace(
        "A supported finding [1]",
        `- ${unsafeEvidence} [1]`,
      );
      const unsafeEvidenceMap = new Map(evidenceByCitationKey);
      unsafeEvidenceMap.set("[1]", [
        ...(unsafeEvidenceMap.get("[1]") ?? []),
        unsafeEvidence,
      ]);
      expect(
        validateDeepSearchReportCitations(unsafeReport, unsafeEvidenceMap),
      ).toBe(false);
    }
    expect(
      validateDeepSearchReportCitations(
        validReport.replace("evidence [1]", "evidence [2]"),
        evidenceByCitationKey,
      ),
    ).toBe(false);
    expect(
      validateDeepSearchReportCitations(
        validReport.replace("A supported finding [1]", "An uncited claim"),
        evidenceByCitationKey,
      ),
    ).toBe(false);
    expect(
      validateDeepSearchReportCitations(
        validReport.replace(
          "A supported finding [1]",
          "A hallucinated claim [1]",
        ),
        evidenceByCitationKey,
      ),
    ).toBe(false);
    expect(
      validateDeepSearchReportCitations(
        `${validReport}\nhttps://attacker.example/source`,
        evidenceByCitationKey,
      ),
    ).toBe(false);
    expect(
      validateDeepSearchReportCitations(
        validReport.replaceAll(
          /^(?!## ).+$/gm,
          "Not assessed — insufficient verified evidence.",
        ),
        evidenceByCitationKey,
      ),
    ).toBe(false);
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
      createMetricSpy().metrics,
    );

    const prompt = generateContent.mock.calls[0]?.[0]?.contents as string;
    expect(prompt).toContain("Existing Guideline Analysis:");
    expect(prompt).toContain("guideline-supported treatment path");
  });

  it("includes guideline context in final report prompts", async () => {
    const { metrics, record } = createMetricSpy();
    const generateContent = vi.fn().mockResolvedValue({
      text: "## Executive Summary\nGuideline-seeded report.",
      usageMetadata: {
        promptTokenCount: 19,
        candidatesTokenCount: 5,
        totalTokenCount: 24,
      },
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
      metrics,
    );

    expect(record).toHaveBeenCalledOnce();
    expect(record).toHaveBeenCalledWith(
      "llm.usage",
      expect.objectContaining({
        dims: expect.objectContaining({
          provider: "google",
          feature: "deep-search-report",
          status: "succeeded",
        }),
        values: expect.objectContaining({
          requestTokens: 19,
          responseTokens: 5,
          totalTokens: 24,
          callCount: 1,
        }),
      }),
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
