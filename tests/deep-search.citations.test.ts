import { describe, expect, it, vi } from "vitest";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import {
  type DeepSearchRoundResult,
  generateDeepSearchReport,
  runDeepSearchRound,
  runDeepSearchRoundV3,
} from "../workers/deep-search/gemini-grounding";
import {
  buildCitationDirectory,
  buildRoundScopedSourceId,
  buildVerifiedEvidenceReport,
  resolveRoundSequence,
  validateDeepSearchReportCitations,
} from "../workers/deep-search/index";
import { buildGroundedEvidenceBundle } from "../workers/shared/grounded-evidence";

const searchEnv = { GROUNDED_EVIDENCE_V1_DEEP_SEARCH: "true" };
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
    contradictions: [],
    sources: [
      {
        id: "g1",
        title: input.title,
        url: input.url,
        provenance: "provider_grounding",
        providerChunkIndex: input.providerChunkIndex ?? 0,
      },
    ],
    rawResponse: null,
  };
}

describe("deep search citations", () => {
  it("reuses a persisted grounded bundle without repeating Search", async () => {
    const text = "EGFR evidence was reported.";
    const bundle = buildGroundedEvidenceBundle({
      status: "completed",
      outputs: [
        { type: "google_search_call", arguments: { queries: ["EGFR"] } },
        {
          type: "text",
          text,
          annotations: [
            {
              type: "url_citation",
              url: "https://example.org/egfr",
              start_index: 0,
              end_index: 27,
            },
          ],
        },
      ],
    });
    const span = bundle.spans[0];
    const source = bundle.sources[0];
    if (!span || !source) throw new Error("Expected grounded fixture");
    const create = vi.fn();
    const generateContent = vi.fn().mockResolvedValue({
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify({
                  claims: [
                    {
                      id: "claim:egfr",
                      statement: span.text,
                      citedText: span.text,
                      spanRefs: [span.id],
                      sourceRefs: [source.id],
                      topic: "treatment_alternative",
                    },
                  ],
                }),
              },
            ],
          },
        },
      ],
    });

    await expect(
      runDeepSearchRoundV3(
        {
          google: { interactions: { create }, models: { generateContent } },
        } as never,
        {
          roundNumber: 1,
          intent: "broad",
          userQuery: "EGFR NSCLC treatment evidence",
        },
        { existingBundle: bundle, searchEnv },
      ),
    ).resolves.toMatchObject({ summary: text, assessmentStatus: "assessed" });
    expect(create).not.toHaveBeenCalled();
    expect(generateContent).toHaveBeenCalledOnce();
  });

  it("scopes source IDs per round to avoid cross-round citation mismatches", () => {
    const directory = buildCitationDirectory([
      groundedRound({
        roundNumber: 1,
        intent: "broad",
        title: "Source A",
        url: "https://provider.example/a",
      }),
      groundedRound({
        roundNumber: 2,
        intent: "deep_dive",
        title: "Source B",
        url: "https://provider.example/b",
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
        url: "https://provider.example/same",
      }),
      groundedRound({
        roundNumber: 2,
        intent: "deep_dive",
        title: "Same Source (duplicate title)",
        url: "https://provider.example/same",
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
        patientContext: "NSCLC",
      },
      { searchEnv },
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

  it("rejects a round when provider grounding metadata is absent", async () => {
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

    await expect(
      runDeepSearchRound(
        {
          google: { models: { generateContent } } as never,
        },
        {
          roundNumber: 1,
          intent: "broad",
          userQuery: "What next?",
          patientContext: "NSCLC",
        },
        { searchEnv },
      ),
    ).rejects.toThrow(
      "Google Search returned no verifiable grounding metadata",
    );
  });

  it("rejects grounding metadata that supports none of the report claims", async () => {
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        queryUsed: "unmapped evidence",
        roundSummary: "The model claims a result.",
        keyFindings: [{ statement: "An unsupported clinical claim." }],
        recommendations: [],
        contradictions: [],
      }),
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
                segment: { text: "Unrelated provider-supported text." },
                groundingChunkIndices: [0],
              },
            ],
          },
        },
      ],
    });

    await expect(
      runDeepSearchRound(
        {
          google: { models: { generateContent } } as never,
        },
        {
          roundNumber: 1,
          intent: "broad",
          userQuery: "What next?",
          patientContext: "NSCLC",
        },
        { searchEnv },
      ),
    ).rejects.toThrow(
      "Google Search returned no verifiable grounding metadata",
    );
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

  it("validates deterministic localized grounded report sections", () => {
    const dictionary = getMergedDictionary("zh");
    const secondOpinion =
      dictionary.dashboard.secondOpinionPage.report.executiveSummary;
    const tumorBoard = dictionary.dashboard.molecularTumorBoard.sections;
    const evidence = "EGFR 证据摘要";
    const report = [
      `## ${secondOpinion.sections.executiveSummaryTitle}`,
      `${evidence} [1]`,
      `## ${secondOpinion.sections.treatmentOptionsTitle}`,
      dictionary.dashboard.biomarkers.status.notAssessed,
      `## ${tumorBoard.caseFacts}`,
      `${evidence} [1]`,
      `## ${tumorBoard.trials}`,
      dictionary.dashboard.biomarkers.status.notAssessed,
      `## ${tumorBoard.nextSteps}`,
      `${evidence} [1]`,
    ].join("\n");

    expect(
      validateDeepSearchReportCitations(
        report,
        new Map([["[1]", [evidence]]]),
        "zh",
      ),
    ).toBe(true);
  });

  it("renders multiline grounded spans as one citation-bearing line", () => {
    const evidence = "First verified sentence.\nSecond verified sentence.";
    const input = {
      userQuery: "Compare treatments",
      patientContext: "De-identified context",
      language: "en" as const,
      promptVersion: 3,
      rounds: [
        {
          roundNumber: 1,
          goalLabel: "Evidence",
          summary: evidence,
          summaryCitationKeys: ["[1]"],
          assessmentStatus: "assessed" as const,
          keyFindings: [],
          recommendations: [],
          contradictions: [],
        },
      ],
      citations: [
        {
          citationKey: "[1]",
          title: "Verified source",
          url: "https://example.org/evidence",
        },
      ],
    };
    const report = buildVerifiedEvidenceReport(input);

    expect(report).toContain(
      "- First verified sentence. Second verified sentence. [1]",
    );
    expect(
      validateDeepSearchReportCitations(report, new Map([["[1]", [evidence]]])),
    ).toBe(true);
  });

  it("routes verified treatment and trial claims into their report sections", () => {
    const treatmentEvidence =
      "Verified treatment evidence compares efficacy and adverse effects.";
    const trialEvidence =
      "A verified phase 3 trial reports comparative treatment outcomes.";
    const report = buildVerifiedEvidenceReport({
      userQuery: "Compare treatments",
      language: "en",
      promptVersion: 3,
      rounds: [
        {
          roundNumber: 1,
          goalLabel: "Evidence",
          summary: treatmentEvidence,
          summaryCitationKeys: ["[1]"],
          assessmentStatus: "assessed",
          keyFindings: [
            {
              statement: treatmentEvidence,
              focus: "treatment_alternative",
              citationKeys: ["[1]"],
              assessmentStatus: "assessed",
            },
            {
              statement: trialEvidence,
              focus: "trial",
              citationKeys: ["[2]"],
              assessmentStatus: "assessed",
            },
          ],
          recommendations: [],
          contradictions: [],
        },
      ],
      citations: [
        {
          citationKey: "[1]",
          title: "Treatment source",
          url: "https://example.org/treatment",
        },
        {
          citationKey: "[2]",
          title: "Trial source",
          url: "https://example.org/trial",
        },
      ],
    });

    expect(report).toMatch(
      /## Treatment Options\n- Verified treatment evidence compares efficacy and adverse effects\. \[1\]/,
    );
    expect(report).toMatch(
      /## Case Studies & Trials\n- A verified phase 3 trial reports comparative treatment outcomes\. \[2\]/,
    );
  });

  it("builds a concise non-repeating patient report for prompt version 4", () => {
    const summary = "Two treatment approaches have comparative evidence.";
    const option = "Treatment A delayed progression longer than treatment B.";
    const trial = "One phase 3 trial compared the two treatments directly.";
    const question = "Ask which trial population is most similar to you.";
    const report = buildVerifiedEvidenceReport({
      userQuery: "Compare treatments",
      language: "en",
      promptVersion: 4,
      rounds: [
        {
          roundNumber: 1,
          goalLabel: "Evidence",
          summary,
          summaryCitationKeys: ["[1]"],
          assessmentStatus: "assessed",
          keyFindings: [
            {
              statement: option,
              focus: "treatment_alternative",
              citationKeys: ["[1]"],
              assessmentStatus: "assessed",
            },
            {
              statement: option,
              focus: "treatment_alternative",
              citationKeys: ["[1]"],
              assessmentStatus: "assessed",
            },
            {
              statement: trial,
              focus: "trial",
              citationKeys: ["[2]"],
              assessmentStatus: "assessed",
            },
          ],
          recommendations: [
            {
              action: question,
              citationKeys: ["[1]"],
              assessmentStatus: "assessed",
            },
          ],
          contradictions: [],
        },
      ],
      citations: [
        { citationKey: "[1]", title: "Comparison", url: "https://one.test" },
        { citationKey: "[2]", title: "Trial", url: "https://two.test" },
      ],
    });

    expect(report).toContain("## What the research found");
    expect(report).toContain("## Options and trade-offs");
    expect(report).toContain("## Questions for your care team");
    expect(report.match(new RegExp(option, "gu"))).toHaveLength(1);
    expect(
      validateDeepSearchReportCitations(
        report,
        new Map([
          ["[1]", [summary, option, question]],
          ["[2]", [trial]],
        ]),
        "en",
        4,
      ),
    ).toBe(true);
  });

  it("omits empty optional sections instead of claiming verified evidence was not assessed", () => {
    const summary = "Two treatment approaches have comparative evidence.";
    const option = "Treatment A delayed progression longer than treatment B.";
    const trial = "One phase 3 trial compared the two treatments directly.";
    const report = buildVerifiedEvidenceReport({
      userQuery: "Compare treatments",
      language: "en",
      promptVersion: 5,
      rounds: [
        {
          roundNumber: 1,
          goalLabel: "Evidence",
          summary,
          summaryCitationKeys: ["[1]"],
          assessmentStatus: "assessed",
          keyFindings: [
            {
              statement: option,
              focus: "treatment_alternative",
              citationKeys: ["[1]"],
              assessmentStatus: "assessed",
            },
            {
              statement: trial,
              focus: "trial",
              citationKeys: ["[2]"],
              assessmentStatus: "assessed",
            },
          ],
          recommendations: [],
          contradictions: [],
        },
      ],
      citations: [
        { citationKey: "[1]", title: "Comparison", url: "https://one.test" },
        { citationKey: "[2]", title: "Trial", url: "https://two.test" },
      ],
    });

    expect(report).not.toContain("## Evidence details");
    expect(report).not.toContain("## Questions for your care team");
    expect(report).not.toContain("Not assessed");
    expect(
      validateDeepSearchReportCitations(
        report,
        new Map([
          ["[1]", [summary, option]],
          ["[2]", [trial]],
        ]),
        "en",
        5,
      ),
    ).toBe(true);
  });

  it("projects only a population topic into grounded round prompts", async () => {
    const roundSummary = "Focused evidence summary.";
    const generateContent = vi.fn().mockResolvedValue({
      text: JSON.stringify({
        queryUsed: "EGFR NSCLC osimertinib resistance",
        roundSummary,
        keyFindings: [],
        recommendations: [],
        sources: [],
      }),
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
                segment: { text: roundSummary },
                groundingChunkIndices: [0],
              },
            ],
          },
        },
      ],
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
        biomarkerContext: "Private marker note",
        priorInsights: ["Private prior finding"],
      },
      { searchEnv },
    );

    const prompt = generateContent.mock.calls[0]?.[0]?.contents as string;
    expect(prompt).toContain('"topic":"lung cancer"');
    expect(prompt).not.toMatch(
      /guideline-supported treatment path|Private marker note|Private prior finding|EGFR-mutated NSCLC|What next/,
    );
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
    expect(resolveRoundSequence(true, 1)).toEqual(["deep_dive"]);
  });
});

describe("claim-level citation binding", () => {
  const statement = "The first cohort was evaluated.";
  const rationale = "A separate study measured this endpoint.";
  const unsupported = "The second cohort was evaluated and results improved.";
  async function legacyRound() {
    const text = JSON.stringify({
      roundSummary: "中文摘要",
      keyFindings: [
        { statement, rationale },
        { statement: unsupported },
        { statement: "An invalid source set." },
        { statement: "Short claim." },
      ],
    });
    const start = new TextEncoder().encode(
      text.slice(0, text.indexOf(statement)),
    ).length;
    const shortStart = new TextEncoder().encode(
      text.slice(0, text.indexOf("Short claim.")),
    ).length;
    const generateContent = vi.fn().mockResolvedValue({
      text,
      candidates: [
        {
          groundingMetadata: {
            groundingChunks: [
              { web: { uri: "https://example.org/one" } },
              { web: { uri: "https://example.org/two" } },
            ],
            groundingSupports: [
              {
                segment: {
                  startIndex: start,
                  endIndex: start + statement.length,
                },
                groundingChunkIndices: [0],
              },
              { segment: { text: rationale }, groundingChunkIndices: [1] },
              {
                segment: { text: "The second cohort was evaluated" },
                groundingChunkIndices: [1],
              },
              {
                segment: { text: "An invalid source set." },
                groundingChunkIndices: [0, 99],
              },
              {
                segment: {
                  text: "Short claim.",
                  startIndex: shortStart,
                  endIndex: shortStart + 2,
                },
                groundingChunkIndices: [1],
              },
            ],
          },
        },
      ],
    });
    return runDeepSearchRound(
      { google: { models: { generateContent } } } as never,
      {
        roundNumber: 1,
        intent: "broad",
        userQuery: "What was evaluated?",
        patientContext: "NSCLC",
      },
      { searchEnv },
    );
  }
  it("keeps rationale sources separate and rejects partial spans, substrings and incomplete source sets", async () => {
    const result = await legacyRound();
    expect(result.keyFindings[0]).toMatchObject({
      statement,
      rationale,
      sourceIds: ["g1"],
      rationaleSourceIds: ["g2"],
    });
    expect(result.sources.map(({ id }) => id)).toEqual(["g1", "g2"]);
    for (const item of result.keyFindings.slice(1)) {
      expect(item.assessmentStatus).toBe("insufficient_evidence");
      expect(item.sourceIds).toEqual([]);
    }
    expect(result.assessmentStatus).toBe("insufficient_evidence");
  });
  it("checks each displayed reference against the exact claim, preserving numeric qualifiers and gene notation", () => {
    const evidence = new Map([
      ["[1]", [statement]],
      ["[2]", [rationale]],
      ["[3]", ["p.A_Bdel"]],
    ]);
    const check = (body: string) =>
      validateDeepSearchReportCitations(
        ["## What the research found", body].join("\n"),
        evidence,
        "en",
        5,
      );
    expect(check(statement + " [1]")).toBe(true);
    expect(check(statement + " [1][2]")).toBe(false);
    expect(check("1. " + statement + " [1]")).toBe(true);
    expect(check("p.ABdel [3]")).toBe(false);
    expect(check("p.A_Bdel [3]")).toBe(true);
    expect(
      check(
        statement + " [1]\nNot assessed — insufficient verified evidence. [2]",
      ),
    ).toBe(false);
  });
});

it.each(["false", undefined, "1"])(
  "blocks both grounded adapters when policy is %s",
  async (flag) => {
    const generateContent = vi.fn();
    const client = {
      google: { models: { generateContent } },
      apiKey: "synthetic",
    } as never;
    const input = {
      roundNumber: 1,
      intent: "broad" as const,
      userQuery: "NSCLC treatments",
    };
    const options = { searchEnv: { GROUNDED_EVIDENCE_V1_DEEP_SEARCH: flag } };
    await expect(runDeepSearchRound(client, input, options)).rejects.toThrow(
      "disabled",
    );
    await expect(runDeepSearchRoundV3(client, input, options)).rejects.toThrow(
      "disabled",
    );
    expect(generateContent).not.toHaveBeenCalled();
  },
);
it("does not turn an unsupported or ambiguous topic into a generic search", async () => {
  const generateContent = vi.fn();
  const client = { google: { models: { generateContent } } } as never;
  for (const patientContext of [
    "unmapped context",
    "NSCLC and breast cancer",
  ]) {
    await expect(
      runDeepSearchRound(
        client,
        {
          roundNumber: 1,
          intent: "broad",
          userQuery: "Next options?",
          patientContext,
        },
        { searchEnv },
      ),
    ).rejects.toThrow("topic unavailable");
  }
  expect(generateContent).not.toHaveBeenCalled();
});
