import type { GoogleGenAI } from "@google/genai";
import { TrialMatchPhaseRunner } from "@workers/trial-matcher/runner";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EncryptedLlmCache } from "~/../workers/shared/llm-cache";
import type { WorkerLogger } from "~/../workers/shared/logger";
import { TRIAL_MATCHER_MODEL_TIMEOUT_MS } from "~/../workers/trial-matcher/constants";
import {
  type ClinicalTrial,
  type TrialAssessment,
  type TrialAssessmentRequest,
  TrialMatcherEngine,
  type TrialSearchTerms,
} from "~/../workers/trial-matcher/engine";
import { buildAssessmentBatchPrompt } from "~/../workers/trial-matcher/prompts";
import { clinicalTrialMatches, user } from "~/lib/database/schema";
import type { EligibilityAssessmentTask } from "~/lib/trial-candidate-assessment";
import { createTestContext } from "./utils/test-env";

// Mock GoogleGenAI
const mockGenerateContent = vi.fn();
const mockClient = {
  models: {
    generateContent: mockGenerateContent,
  },
} as unknown as GoogleGenAI;

// Mock Logger
const mockLoggerInfo = vi.fn();
const mockLoggerWarn = vi.fn();
const mockLoggerError = vi.fn();
const mockLogger = {
  scope: "test",
  meta: {},
  debug: vi.fn(),
  info: mockLoggerInfo,
  warn: mockLoggerWarn,
  error: mockLoggerError,
  child: () => mockLogger,
} as unknown as WorkerLogger;

// Mock Fetch
const globalFetch = global.fetch;

describe("TrialMatcherEngine", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let engine: TrialMatcherEngine;
  let runner: TrialMatchPhaseRunner;

  beforeEach(async () => {
    context = await createTestContext({ seed: false });
    engine = new TrialMatcherEngine(mockClient, context.db, mockLogger);
    runner = new TrialMatchPhaseRunner(engine);

    // Reset mocks
    mockGenerateContent.mockReset();
    mockLoggerInfo.mockReset();
    mockLoggerWarn.mockReset();
    mockLoggerError.mockReset();

    global.fetch = vi.fn();
  });

  it("matches biomarker tokens without substring collisions", () => {
    const matcher = engine as unknown as {
      containsClinicalTerm(text: string, term: string): boolean;
    };

    expect(matcher.containsClinicalTerm("metastatic lung cancer", "MET")).toBe(
      false,
    );
    expect(
      matcher.containsClinicalTerm("MET exon 14 skipping mutation", "MET"),
    ).toBe(true);
  });

  it("returns exact governed findings for candidate eligibility batches", async () => {
    const task = {
      baseAssessmentId: "assessment-1",
      candidateId: "candidate-1",
      registryVersionId: "registry-1",
      registryDigest: `sha256:${"a".repeat(64)}`,
      patientManifestDigest: `sha256:${"b".repeat(64)}`,
      criteria: [
        {
          id: "criterion-1",
          text: "Confirmed lung cancer",
          kind: "inclusion",
          logic: "all",
          assessmentScope: "assessed",
        },
      ],
      patientEvidence: [
        {
          id: "evidence-1",
          kind: "diagnosis",
          value: "Lung cancer",
          verification: "unverified",
          observedAt: "2026-08-23T00:00:00.000Z",
          precision: "exact",
          provenance: "document:1",
          contradiction: "none",
          permittedUse: "eligibility-drafting",
          sourceId: "document-1",
          sourceDigest: `sha256:${"c".repeat(64)}`,
        },
      ],
    } satisfies EligibilityAssessmentTask;
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        candidates: [
          {
            candidateId: task.candidateId,
            outputs: [
              {
                criterionId: "criterion-1",
                state: "met",
                patientEvidenceRefs: ["evidence-1"],
                registryEvidenceRef: "registry-1#criterion-1",
                rationale: "The governed diagnosis supports the criterion.",
              },
            ],
          },
        ],
      }),
    });

    const result = await engine.assessCandidateEligibilityTasks({
      tasks: [task],
      modelVersion: "gemini-test",
      promptVersion: "eligibility-prompt/1",
    });

    expect(result[task.candidateId]).toEqual({
      outputs: [
        expect.objectContaining({
          criterionId: "criterion-1",
          state: "met",
          patientEvidenceRefs: ["evidence-1"],
          registryEvidenceRef: "registry-1#criterion-1",
        }),
      ],
    });
    const request = mockGenerateContent.mock.calls[0]?.[0] as {
      config?: Record<string, unknown>;
    };
    expect(request.config).not.toHaveProperty("tools");
  });

  it("uses the abortable Gemini REST path for worker eligibility calls", async () => {
    const task = {
      baseAssessmentId: "assessment-1",
      candidateId: "candidate-1",
      registryVersionId: "registry-1",
      registryDigest: `sha256:${"a".repeat(64)}`,
      patientManifestDigest: `sha256:${"b".repeat(64)}`,
      criteria: [
        {
          id: "criterion-1",
          text: "Confirmed lung cancer",
          kind: "inclusion",
          logic: "all",
          assessmentScope: "assessed",
        },
      ],
      patientEvidence: [],
    } satisfies EligibilityAssessmentTask;
    const fetchMock = global.fetch as ReturnType<typeof vi.fn>;
    fetchMock.mockResolvedValueOnce(
      Response.json({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    candidates: [
                      {
                        candidateId: task.candidateId,
                        outputs: [
                          {
                            criterionId: "criterion-1",
                            state: "unknown",
                            patientEvidenceRefs: [],
                            registryEvidenceRef: "registry-1#criterion-1",
                            rationale: "No governed evidence was available.",
                          },
                        ],
                      },
                    ],
                  }),
                },
              ],
            },
          },
        ],
      }),
    );

    const result = await engine.assessCandidateEligibilityTasks({
      tasks: [task],
      modelVersion: "gemini-test",
      promptVersion: "eligibility-prompt/1",
      apiKey: "test-api-key",
    });

    expect(result[task.candidateId]?.outputs?.[0]?.state).toBe("unknown");
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining(":generateContent"),
      expect.objectContaining({
        headers: expect.objectContaining({
          "x-goog-api-key": "test-api-key",
        }),
        signal: expect.any(AbortSignal),
      }),
    );
    expect(mockGenerateContent).not.toHaveBeenCalled();
  });

  it("preserves pediatric trial ages while bounding patient ages", () => {
    const ageParser = engine as unknown as {
      parseCtgovAge(value: string): number | null;
      normalizeAge(value: unknown): number | undefined;
    };

    expect(ageParser.parseCtgovAge("6 Months")).toBeCloseTo(0.5);
    expect(ageParser.normalizeAge(151)).toBeUndefined();
  });

  it("partitions enhanced assessment batches within the evidence packet bound", () => {
    const batcher = engine as unknown as {
      buildAssessmentBatches(
        trials: TrialAssessmentRequest[],
        context: { safeContext: string; searchSignalText: string },
        promptVersion?: number,
      ): Array<
        Array<
          TrialAssessmentRequest & {
            safeCriteria: string;
          }
        >
      >;
    };
    const safeContext = "P".repeat(8_234);
    const trials = Array.from({ length: 16 }, (_, index) => ({
      trialKey: `NCT${String(index).padStart(8, "0")}-${index}`,
      trialTitle: `Registry trial ${index}`,
      nctId: `NCT${String(index).padStart(8, "0")}`,
      eligibilityCriteria: "C".repeat(index === 0 ? 16_668 : 5_624),
    }));

    const batches = batcher.buildAssessmentBatches(
      trials,
      {
        safeContext,
        searchSignalText: "signals",
      },
      2,
    );

    expect(batches.length).toBeGreaterThan(1);
    expect(batches.flat()).toHaveLength(trials.length);
    for (const batch of batches) {
      expect(() =>
        buildAssessmentBatchPrompt({
          languageInstruction: "",
          safeContext,
          searchSignalText: "signals",
          trials: batch,
          promptVersion: 2,
          language: "en",
        }),
      ).not.toThrow();
    }
  });

  it("keeps a line-dense single-trial assessment within the evidence packet bound", () => {
    const batcher = engine as unknown as {
      buildAssessmentBatches(
        trials: TrialAssessmentRequest[],
        context: { safeContext: string; searchSignalText: string },
        promptVersion?: number,
      ): Array<
        Array<
          TrialAssessmentRequest & {
            safeCriteria: string;
          }
        >
      >;
    };
    const eligibilityCriteria = Array.from(
      { length: 230 },
      (_, index) => `- Inclusion criterion ${index + 1}: ${"C".repeat(28)}`,
    ).join("\n");

    const batches = batcher.buildAssessmentBatches(
      [
        {
          trialKey: "NCT00000017-0",
          trialTitle: "Line-dense registry trial",
          nctId: "NCT00000017",
          eligibilityCriteria,
        },
      ],
      {
        safeContext: "Patient evidence",
        searchSignalText: "signals",
      },
      2,
    );

    expect(batches).toHaveLength(1);
    expect(batches[0]?.[0]?.safeCriteria.length).toBeGreaterThan(0);
    // The governed packet has room for every criterion; preserve the tail.
    expect(batches[0]?.[0]?.safeCriteria).toBe(eligibilityCriteria);
    expect(batches[0]?.[0]?.safeCriteria).toContain("Inclusion criterion 230");
    expect(() =>
      buildAssessmentBatchPrompt({
        languageInstruction: "",
        safeContext: "Patient evidence",
        searchSignalText: "signals",
        trials: batches[0] ?? [],
        promptVersion: 2,
        language: "en",
      }),
    ).not.toThrow();
  });

  it("resolves enhanced criterion IDs to exact registry wording", () => {
    const normalizer = engine as unknown as {
      normalizeCriteriaAssessments(
        value: unknown,
        strict: boolean,
        allowedPatientReferences: Set<string>,
        registryCriteria: string,
      ): Array<{ criterion: string; result: string }>;
    };

    const result = normalizer.normalizeCriteriaAssessments(
      [
        {
          criterion_id: "criterion:1",
          criterion: "Adults are eligible from age 18",
          result: "unclear",
          patient_evidence_refs: [],
          missing_information: ["Confirm age"],
        },
      ],
      true,
      new Set(["patient:1"]),
      "- Age 18 years or older",
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.criterion).toBe("Age 18 years or older");
  });

  it("does not require duplicated criterion text when a registry ID is supplied", () => {
    const normalizer = engine as unknown as {
      normalizeCriteriaAssessments(
        value: unknown,
        strict: boolean,
        allowedPatientReferences: Set<string>,
        registryCriteria: string,
      ): Array<{ criterion: string; result: string }>;
    };

    const result = normalizer.normalizeCriteriaAssessments(
      [
        {
          criterion_id: "criterion:1",
          result: "unknown",
          patient_evidence_refs: [],
          missing_information: ["Confirm age"],
        },
      ],
      true,
      new Set(["patient:1"]),
      "- Age 18 years or older",
    );

    expect(result).toEqual([
      {
        criterion: "Age 18 years or older",
        result: "unclear",
        patient_evidence_refs: [],
        missing_information: ["Confirm age"],
      },
    ]);
  });

  it("abstains on enhanced criterion IDs absent from registry evidence", () => {
    const normalizer = engine as unknown as {
      normalizeCriteriaAssessments(
        value: unknown,
        strict: boolean,
        allowedPatientReferences: Set<string>,
        registryCriteria: string,
      ): Array<{ criterion: string; result: string }>;
    };

    expect(
      normalizer.normalizeCriteriaAssessments(
        [
          {
            criterion_id: "criterion:2",
            criterion: "Invented criterion",
            result: "unclear",
            patient_evidence_refs: [],
            missing_information: ["Confirm criterion"],
          },
        ],
        true,
        new Set(["patient:1"]),
        "- Age 18 years or older",
      ),
    ).toEqual([
      {
        criterion: "Age 18 years or older",
        result: "unclear",
        patient_evidence_refs: [],
        missing_information: ["Trial site must verify: Age 18 years or older"],
      },
    ]);
  });

  it("does not fail an enhanced batch when the model invents a criterion ID", async () => {
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify([
        {
          trialKey: "NCT00000001-0",
          nctId: "NCT00000001",
          decision: "More Information Needed",
          rationale: "The trial site must verify eligibility.",
          matched_criteria: [],
          missing_information: ["Confirm eligibility"],
          criteria_assessments: [
            {
              criterion_id: "criterion:2",
              result: "unclear",
              patient_evidence_refs: [],
              missing_information: ["Confirm criterion"],
            },
          ],
        },
      ]),
    });

    await expect(
      engine.runAssessBatch(
        [
          {
            trialKey: "NCT00000001-0",
            trialTitle: "Registry trial",
            nctId: "NCT00000001",
            eligibilityCriteria: "- Age 18 years or older",
          },
        ],
        "Patient context",
        {
          condition: "Lung cancer",
          biomarkers: [],
          location: "",
          conditionKeywords: [],
          keywords: [],
          mutationKeywords: [],
          negativeKeywords: [],
          demographics: {},
        },
        "en",
        null,
        2,
      ),
    ).resolves.toMatchObject({
      "NCT00000001-0": {
        criteria_assessments: [
          {
            criterion: "Age 18 years or older",
            result: "unclear",
          },
        ],
      },
    });
  });

  it.each(
    [false, true].flatMap((preexisting) => [
      { preexisting, raw: "[]" },
      { preexisting, raw: "not JSON" },
      {
        preexisting,
        raw: JSON.stringify([
          { trialKey: "NCT00000001-0", nctId: "NCT00000002" },
        ]),
      },
      {
        preexisting,
        raw: JSON.stringify([
          { trialKey: "NCT00000001-0" },
          { trialKey: "NCT00000001-0" },
        ]),
      },
    ]),
  )(
    "recovers from an invalid assessment cache entry ($preexisting, $raw)",
    async ({ preexisting, raw }) => {
      const cache = await EncryptedLlmCache.fromEnv(context.env);
      if (preexisting) {
        vi.spyOn(cache, "read").mockResolvedValueOnce({
          response: raw,
          metadata: null,
          version: 1,
          cacheKey: "old-invalid-entry",
          expiresAt: null,
        });
      }
      const cachedEngine = new TrialMatcherEngine(
        mockClient,
        context.db,
        mockLogger,
        undefined,
        cache,
      );
      const assess = () =>
        cachedEngine.runAssessBatch(
          [
            {
              trialKey: "NCT00000001-0",
              trialTitle: "Registry trial",
              nctId: "NCT00000001",
              eligibilityCriteria: "- Age 18 years or older",
            },
          ],
          "Patient context",
          {
            condition: "Lung cancer",
            biomarkers: [],
            location: "",
            conditionKeywords: [],
            keywords: [],
            mutationKeywords: [],
            negativeKeywords: [],
            demographics: {},
          },
          "en",
          null,
          2,
        );
      if (!preexisting) {
        mockGenerateContent.mockResolvedValueOnce({ text: raw });
        await expect(assess()).rejects.toThrow(/Enhanced trial output/);
      }
      mockGenerateContent.mockResolvedValueOnce({
        text: JSON.stringify([
          {
            trialKey: "NCT00000001-0",
            nctId: "NCT00000001",
            decision: "More Information Needed",
            rationale: "The trial site must verify eligibility.",
            matched_criteria: [],
            missing_information: ["Confirm eligibility"],
          },
        ]),
      });
      await expect(assess()).resolves.toMatchObject({
        "NCT00000001-0": { decision: "More Information Needed" },
      });
      expect(mockGenerateContent).toHaveBeenCalledTimes(preexisting ? 1 : 2);
      await expect(assess()).resolves.toHaveProperty("NCT00000001-0");
      expect(mockGenerateContent).toHaveBeenCalledTimes(preexisting ? 1 : 2);
    },
  );

  it("supplies stable criterion IDs in enhanced assessment prompts", () => {
    const { prompt } = buildAssessmentBatchPrompt({
      languageInstruction: "",
      safeContext: "Patient context",
      searchSignalText: "signals",
      trials: [
        {
          trialKey: "NCT00000001-0",
          trialTitle: "Registry trial",
          nctId: "NCT00000001",
          eligibilityCriteria: "- Age 18 years or older",
          safeCriteria: "- Age 18 years or older",
        },
      ],
      promptVersion: 2,
      language: "en",
    });

    expect(prompt).toContain("[criterion:1] Age 18 years or older");
    expect(prompt).toContain("copying its supplied criterion_id exactly");
  });

  it("allows enhanced assessments to omit the optional score breakdown", () => {
    const normalizer = engine as unknown as {
      normalizeScoreBreakdown(
        value: unknown,
        strict: boolean,
        allowedReferences: Set<string>,
      ): Array<{ factor: string; score: number; evidence_refs: string[] }>;
    };

    expect(
      normalizer.normalizeScoreBreakdown(
        undefined,
        true,
        new Set(["patient:1", "trial:1"]),
      ),
    ).toEqual([]);
  });

  it("falls back to grounded unclear assessments when criteria output is omitted", () => {
    const normalizer = engine as unknown as {
      normalizeCriteriaAssessments(
        value: unknown,
        strict: boolean,
        allowedPatientReferences: Set<string>,
        registryCriteria: string,
      ): Array<{
        criterion: string;
        result: string;
        patient_evidence_refs: string[];
        missing_information: string[];
      }>;
    };

    expect(
      normalizer.normalizeCriteriaAssessments(
        undefined,
        true,
        new Set(["patient:1"]),
        [
          "Inclusion Criteria:",
          "- Age 18 years or older",
          "- Confirmed metastatic disease",
        ].join("\n"),
      ),
    ).toEqual([
      {
        criterion: "Age 18 years or older",
        criterion_kind: "inclusion",
        result: "unclear",
        patient_evidence_refs: [],
        missing_information: ["Trial site must verify: Age 18 years or older"],
      },
      {
        criterion: "Confirmed metastatic disease",
        criterion_kind: "inclusion",
        result: "unclear",
        patient_evidence_refs: [],
        missing_information: [
          "Trial site must verify: Confirmed metastatic disease",
        ],
      },
    ]);
  });

  it("downgrades unsupported assessed criteria to grounded unclear findings", () => {
    const normalizer = engine as unknown as {
      normalizeCriteriaAssessments(
        value: unknown,
        strict: boolean,
        allowedPatientReferences: Set<string>,
        registryCriteria: string,
      ): Array<{
        criterion: string;
        result: string;
        patient_evidence_refs: string[];
        missing_information: string[];
      }>;
    };

    expect(
      normalizer.normalizeCriteriaAssessments(
        [
          {
            criterion_id: "criterion:1",
            result: "met",
            patient_evidence_refs: [],
            missing_information: [],
          },
        ],
        true,
        new Set(["patient:1"]),
        "- Age 18 years or older",
      ),
    ).toEqual([
      {
        criterion: "Age 18 years or older",
        result: "unclear",
        patient_evidence_refs: [],
        missing_information: ["Trial site must verify: Age 18 years or older"],
      },
    ]);
  });

  it("abstains when an enhanced criterion result uses an unsupported label", () => {
    const normalizer = engine as unknown as {
      normalizeCriteriaAssessments(
        value: unknown,
        strict: boolean,
        allowedPatientReferences: Set<string>,
        registryCriteria: string,
      ): Array<{
        criterion: string;
        result: string;
        patient_evidence_refs: string[];
        missing_information: string[];
      }>;
    };

    expect(
      normalizer.normalizeCriteriaAssessments(
        [
          {
            criterion_id: "criterion:1",
            result: "insufficient information",
            patient_evidence_refs: [],
            missing_information: [],
          },
        ],
        true,
        new Set(["patient:1"]),
        "- Age 18 years or older",
      ),
    ).toEqual([
      {
        criterion: "Age 18 years or older",
        result: "unclear",
        patient_evidence_refs: [],
        missing_information: ["Trial site must verify: Age 18 years or older"],
      },
    ]);
  });

  it("indexes paragraph-style registry criteria for grounded fallback", () => {
    const normalizer = engine as unknown as {
      normalizeCriteriaAssessments(
        value: unknown,
        strict: boolean,
        allowedPatientReferences: Set<string>,
        registryCriteria: string,
      ): Array<{ criterion: string; result: string }>;
    };

    const result = normalizer.normalizeCriteriaAssessments(
      undefined,
      true,
      new Set(["patient:1"]),
      "Eligibility Criteria:\n\nAdults age 18 years or older.",
    );

    expect(result).toEqual([
      expect.objectContaining({
        criterion: "Adults age 18 years or older.",
        result: "unclear",
      }),
    ]);
  });

  it("fills omitted registry criteria with grounded unclear assessments", () => {
    const normalizer = engine as unknown as {
      normalizeCriteriaAssessments(
        value: unknown,
        strict: boolean,
        allowedPatientReferences: Set<string>,
        registryCriteria: string,
      ): Array<{ criterion: string; result: string }>;
    };

    const result = normalizer.normalizeCriteriaAssessments(
      [
        {
          criterion_id: "criterion:1",
          result: "unclear",
          patient_evidence_refs: [],
          missing_information: ["Confirm age"],
        },
      ],
      true,
      new Set(["patient:1"]),
      "- Age 18 years or older\n- Confirmed metastatic disease",
    );

    expect(result).toHaveLength(2);
    expect(result[1]).toMatchObject({
      criterion: "Confirmed metastatic disease",
      result: "unclear",
    });
  });

  it("preserves registry-authored inclusion and exclusion sections", () => {
    const normalizer = engine as unknown as {
      normalizeCriteriaAssessments(
        value: unknown,
        strict: boolean,
        allowedPatientReferences: Set<string>,
        registryCriteria: string,
      ): Array<{
        criterion: string;
        criterion_kind?: string;
        result: string;
      }>;
    };

    const result = normalizer.normalizeCriteriaAssessments(
      undefined,
      true,
      new Set(["patient:1"]),
      [
        "Inclusion Criteria:",
        "- EGFR mutation required",
        "Exclusion Criteria:",
        "- Active uncontrolled infection",
      ].join("\n"),
    );

    expect(result).toEqual([
      expect.objectContaining({
        criterion: "EGFR mutation required",
        criterion_kind: "inclusion",
        result: "unclear",
      }),
      expect.objectContaining({
        criterion: "Active uncontrolled infection",
        criterion_kind: "exclusion",
        result: "unclear",
      }),
    ]);
  });

  afterEach(() => {
    context.dispose();
    global.fetch = globalFetch;
  });

  it("expands search queries using condition synonyms (MeSH terms)", async () => {
    const patientId = "patient-123";

    // Create user to satisfy FK
    await context.db.insert(user).values({
      id: patientId,
      email: "test@example.com",
      name: "Test User",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    // 1. Mock LLM Response for Search Terms extraction
    // We return specific synonyms to verify they generate new query plans
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        condition: "Glioblastoma",
        conditionKeywords: ["GBM", "Astrocytoma"], // These should trigger new condition searches
        biomarkers: ["EGFR"],
        location: "New York",
        keywords: [],
        mutationKeywords: [],
        demographics: { sex: "male", minAge: 50, maxAge: 60 },
      }),
    });

    // 2. Mock ClinicalTrials.gov API response
    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({ studies: [] }),
    });

    await runner.runCanonical({
      patientId,
      contextSummary: "Patient has Glioblastoma.",
      language: "en",
    });

    // 4. Verify Fetch Calls
    const fetchCalls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
    const urls = fetchCalls.map((call: unknown[]) => String(call[0]));

    // Should search for the primary condition
    expect(
      urls.some((u: string) => u.includes("query.cond=Glioblastoma")),
    ).toBe(true);

    // Should search for the synonyms as primary conditions (New Logic)
    expect(urls.some((u: string) => u.includes("query.cond=GBM"))).toBe(true);
    expect(urls.some((u: string) => u.includes("query.cond=Astrocytoma"))).toBe(
      true,
    );
  });

  it("filters out observational trials even when condition matches", async () => {
    const patientId = "patient-filter-observational";

    await context.db.insert(user).values({
      id: patientId,
      email: "filter-observational@example.com",
      name: "Filter Observational",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        condition: "Cholangiocarcinoma",
        conditionKeywords: [],
        biomarkers: [],
        location: "United States",
        keywords: [],
        mutationKeywords: [],
        demographics: {},
      }),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        studies: [
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTOBS",
                officialTitle: "Observational registry in Cholangiocarcinoma",
              },
              statusModule: { overallStatus: "RECRUITING" },
              designModule: { studyType: "OBSERVATIONAL" },
              eligibilityModule: {
                eligibilityCriteria: "Criteria",
                sex: "ALL",
              },
              conditionsModule: { conditions: ["Cholangiocarcinoma"] },
              contactsLocationsModule: {
                locations: [{ country: "United States" }],
              },
            },
          },
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTTREAT",
                officialTitle: "Targeted therapy in Cholangiocarcinoma",
              },
              statusModule: { overallStatus: "RECRUITING" },
              designModule: {
                studyType: "INTERVENTIONAL",
                designInfo: { primaryPurpose: "TREATMENT" },
              },
              eligibilityModule: {
                eligibilityCriteria: "Criteria",
                sex: "ALL",
              },
              conditionsModule: { conditions: ["Cholangiocarcinoma"] },
              contactsLocationsModule: {
                locations: [{ country: "United States" }],
              },
            },
          },
        ],
      }),
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: "[]",
    });

    await runner.runCanonical({
      patientId,
      contextSummary: "Patient has cholangiocarcinoma.",
      language: "en",
      assessmentLimit: 10,
    });

    const matches = await context.db
      .select()
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));

    expect(matches.some((match) => match.nctId === "NCTOBS")).toBe(false);
    expect(matches.some((match) => match.nctId === "NCTTREAT")).toBe(true);
  });

  it("filters out interventional non-treatment primary purpose trials", async () => {
    const patientId = "patient-filter-primary-purpose";

    await context.db.insert(user).values({
      id: patientId,
      email: "filter-primary-purpose@example.com",
      name: "Filter Primary Purpose",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        condition: "Cholangiocarcinoma",
        conditionKeywords: [],
        biomarkers: [],
        location: "United States",
        keywords: [],
        mutationKeywords: [],
        demographics: {},
      }),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        studies: [
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTDIAG",
                officialTitle: "Diagnostic imaging in Cholangiocarcinoma",
              },
              statusModule: { overallStatus: "RECRUITING" },
              designModule: {
                studyType: "INTERVENTIONAL",
                designInfo: { primaryPurpose: "DIAGNOSTIC" },
              },
              eligibilityModule: {
                eligibilityCriteria: "Criteria",
                sex: "ALL",
              },
              conditionsModule: { conditions: ["Cholangiocarcinoma"] },
              contactsLocationsModule: {
                locations: [{ country: "United States" }],
              },
            },
          },
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTTREAT2",
                officialTitle: "Immunotherapy in Cholangiocarcinoma",
              },
              statusModule: { overallStatus: "RECRUITING" },
              designModule: {
                studyType: "INTERVENTIONAL",
                designInfo: { primaryPurpose: "TREATMENT" },
              },
              eligibilityModule: {
                eligibilityCriteria: "Criteria",
                sex: "ALL",
              },
              conditionsModule: { conditions: ["Cholangiocarcinoma"] },
              contactsLocationsModule: {
                locations: [{ country: "United States" }],
              },
            },
          },
        ],
      }),
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: "[]",
    });

    await runner.runCanonical({
      patientId,
      contextSummary: "Patient has cholangiocarcinoma.",
      language: "en",
      assessmentLimit: 10,
    });

    const matches = await context.db
      .select()
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));

    expect(matches.some((match) => match.nctId === "NCTDIAG")).toBe(false);
    expect(matches.some((match) => match.nctId === "NCTTREAT2")).toBe(true);
  });

  it("does not expand condition searches using broad umbrella terms", async () => {
    const patientId = "patient-filter-broad-condition-keywords";

    await context.db.insert(user).values({
      id: patientId,
      email: "filter-broad-keywords@example.com",
      name: "Filter Broad Condition Keywords",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        condition: "Cholangiocarcinoma",
        conditionKeywords: [
          "Bile Duct Cancer",
          "Solid Tumor",
          "Advanced Solid Tumor",
        ],
        biomarkers: [],
        location: "United States",
        keywords: [],
        mutationKeywords: [],
        demographics: {},
      }),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({ studies: [] }),
    });

    await runner.runCanonical({
      patientId,
      contextSummary: "Patient summary",
      language: "en",
      assessmentLimit: 5,
    });

    const fetchCalls = (global.fetch as ReturnType<typeof vi.fn>).mock.calls;
    const urls = fetchCalls.map((call: unknown[]) => String(call[0]));

    expect(
      urls.some((u: string) => u.includes("query.cond=Bile+Duct+Cancer")),
    ).toBe(true);
    expect(urls.some((u: string) => u.includes("query.cond=Solid+Tumor"))).toBe(
      false,
    );
    expect(
      urls.some((u: string) => u.includes("query.cond=Advanced+Solid+Tumor")),
    ).toBe(false);
  });

  it("includes basket solid tumor trials even without biomarker overlap but favors overlaps", async () => {
    const patientId = "patient-filter-basket-trials";

    await context.db.insert(user).values({
      id: patientId,
      email: "filter-basket@example.com",
      name: "Filter Basket Trials",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        condition: "Cholangiocarcinoma",
        conditionKeywords: [],
        biomarkers: ["IDH1"],
        location: "United States",
        keywords: [],
        mutationKeywords: [],
        demographics: {},
      }),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        studies: [
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTBASKETMATCH",
                officialTitle: "IDH1 inhibitor in advanced solid tumors",
              },
              statusModule: { overallStatus: "RECRUITING" },
              designModule: {
                studyType: "INTERVENTIONAL",
                designInfo: { primaryPurpose: "TREATMENT" },
              },
              eligibilityModule: {
                eligibilityCriteria: "Inclusion: IDH1 mutation.",
                sex: "ALL",
              },
              conditionsModule: { conditions: ["Advanced Solid Tumors"] },
              contactsLocationsModule: {
                locations: [{ country: "United States" }],
              },
            },
          },
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTBASKETNOMATCH",
                officialTitle:
                  "HER2 therapy in advanced solid tumors and breast cancer",
              },
              statusModule: { overallStatus: "RECRUITING" },
              designModule: {
                studyType: "INTERVENTIONAL",
                designInfo: { primaryPurpose: "TREATMENT" },
              },
              eligibilityModule: {
                eligibilityCriteria: "Inclusion: HER2 expression.",
                sex: "ALL",
              },
              conditionsModule: {
                conditions: ["Advanced Solid Tumors", "Breast Cancer"],
              },
              contactsLocationsModule: {
                locations: [{ country: "United States" }],
              },
            },
          },
        ],
      }),
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: "[]",
    });

    const matchInput = {
      patientId,
      contextSummary: "Patient has cholangiocarcinoma with an IDH1 mutation.",
      language: "en",
      assessmentLimit: 10,
    };
    const discovery = await runner.runSearch(matchInput);
    const readMatches = () =>
      context.db
        .select()
        .from(clinicalTrialMatches)
        .where(eq(clinicalTrialMatches.patientId, patientId));
    const provisional = await readMatches();
    expect(discovery.provisionalCount).toBe(2);
    expect(provisional).toHaveLength(2);
    const assessments: Record<string, TrialAssessment> = {};
    for (const batch of discovery.assessmentBatches) {
      Object.assign(
        assessments,
        await runner.runAssessment({
          batch,
          contextSummary: matchInput.contextSummary,
          language: matchInput.language,
          searchTerms: discovery.searchTerms,
        }),
      );
    }
    const publication = {
      matchInput,
      trials: discovery.trials,
      assessments,
      pendingAssessments: discovery.pendingAssessments,
      preAssessmentReasons: discovery.preAssessmentReasons,
    };
    await expect(
      runner.runPublication({
        ...publication,
        beforePersist: async () => {
          throw new Error("test-stale-attempt");
        },
      }),
    ).rejects.toThrow("test-stale-attempt");
    expect(await readMatches()).toEqual(provisional);
    expect(await runner.runPublication(publication)).toBe(2);
    const matches = await readMatches();
    expect(matches).toHaveLength(2);
    const withOverlap = matches.find(
      (match) => match.nctId === "NCTBASKETMATCH",
    );
    const withoutOverlap = matches.find(
      (match) => match.nctId === "NCTBASKETNOMATCH",
    );

    expect(withOverlap).toBeDefined();
    expect(withoutOverlap).toBeDefined();
    expect(withOverlap?.rankingScore).toBeGreaterThan(
      withoutOverlap?.rankingScore ?? 0,
    );
  });

  it("weights cancer type higher than basket trial relevance", async () => {
    const patientId = "patient-weight-cancer-over-basket";

    await context.db.insert(user).values({
      id: patientId,
      email: "weight-cancer@example.com",
      name: "Weight Cancer",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        condition: "Lung Cancer",
        conditionKeywords: [],
        biomarkers: ["EGFR"],
        location: "United States",
        keywords: [],
        mutationKeywords: [],
        demographics: {},
      }),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        studies: [
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTDISEASE",
                officialTitle: "Lung cancer trial without EGFR requirement",
              },
              statusModule: { overallStatus: "RECRUITING" },
              designModule: {
                studyType: "INTERVENTIONAL",
                designInfo: { primaryPurpose: "TREATMENT" },
              },
              eligibilityModule: {
                eligibilityCriteria: "Inclusion: Lung cancer.",
                sex: "ALL",
              },
              conditionsModule: { conditions: ["Lung Cancer"] },
              contactsLocationsModule: {
                locations: [{ country: "United States" }],
              },
            },
          },
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTBASKETEGFR",
                officialTitle: "EGFR inhibitor in advanced solid tumors",
              },
              statusModule: { overallStatus: "RECRUITING" },
              designModule: {
                studyType: "INTERVENTIONAL",
                designInfo: { primaryPurpose: "TREATMENT" },
              },
              eligibilityModule: {
                eligibilityCriteria:
                  "Inclusion: EGFR alteration in solid tumors.",
                sex: "ALL",
              },
              conditionsModule: { conditions: ["Advanced Solid Tumors"] },
              contactsLocationsModule: {
                locations: [{ country: "United States" }],
              },
            },
          },
        ],
      }),
    });

    mockGenerateContent.mockImplementationOnce((args) => {
      const callArgs = args as {
        contents: { parts: { text: string }[] }[];
      };
      const prompt = callArgs.contents[0]?.parts[0]?.text ?? "";
      const keys = Array.from(prompt.matchAll(/Trial Key: ([^\n]+)/g)).map(
        (match) => match[1] ?? "",
      );
      return {
        text: JSON.stringify(
          keys.filter(Boolean).map((key) => ({
            trialKey: key,
            decision: "Potential Fit",
            rationale: "Test rationale",
            matched_criteria: [],
            missing_information: [],
            relevance_score: 80,
          })),
        ),
      };
    });

    await runner.runCanonical({
      patientId,
      contextSummary: "Patient has lung cancer.",
      language: "en",
      assessmentLimit: 10,
    });

    const matches = await context.db
      .select()
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));

    const diseaseMatch = matches.find((match) => match.nctId === "NCTDISEASE");
    const basketMatch = matches.find(
      (match) => match.nctId === "NCTBASKETEGFR",
    );

    expect(diseaseMatch?.rankingScore).toBeDefined();
    expect(basketMatch?.rankingScore).toBeDefined();
    expect(diseaseMatch?.rankingScore).toBeGreaterThan(
      basketMatch?.rankingScore ?? 0,
    );
  });

  it("prioritizes cancer subtype matches when subtype is known", async () => {
    const patientId = "patient-weight-subtype";

    await context.db.insert(user).values({
      id: patientId,
      email: "weight-subtype@example.com",
      name: "Weight Subtype",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        condition: "Cholangiocarcinoma",
        conditionKeywords: [],
        biomarkers: [],
        location: "United States",
        keywords: [],
        mutationKeywords: [],
        cancerSubtype: "Intrahepatic Cholangiocarcinoma",
        demographics: {},
      }),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        studies: [
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTSUBTYPEMATCH",
                officialTitle: "Study in Intrahepatic Cholangiocarcinoma",
              },
              statusModule: { overallStatus: "RECRUITING" },
              designModule: {
                studyType: "INTERVENTIONAL",
                designInfo: { primaryPurpose: "TREATMENT" },
              },
              eligibilityModule: {
                eligibilityCriteria:
                  "Inclusion: intrahepatic cholangiocarcinoma.",
                sex: "ALL",
              },
              conditionsModule: {
                conditions: [
                  "Cholangiocarcinoma",
                  "Intrahepatic Cholangiocarcinoma",
                ],
              },
              contactsLocationsModule: {
                locations: [{ country: "United States" }],
              },
            },
          },
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTSUBTYPEMISS",
                officialTitle: "Study in Extrahepatic Cholangiocarcinoma",
              },
              statusModule: { overallStatus: "RECRUITING" },
              designModule: {
                studyType: "INTERVENTIONAL",
                designInfo: { primaryPurpose: "TREATMENT" },
              },
              eligibilityModule: {
                eligibilityCriteria:
                  "Inclusion: extrahepatic cholangiocarcinoma.",
                sex: "ALL",
              },
              conditionsModule: {
                conditions: [
                  "Cholangiocarcinoma",
                  "Extrahepatic Cholangiocarcinoma",
                ],
              },
              contactsLocationsModule: {
                locations: [{ country: "United States" }],
              },
            },
          },
        ],
      }),
    });

    mockGenerateContent.mockImplementationOnce((args) => {
      const callArgs = args as {
        contents: { parts: { text: string }[] }[];
      };
      const prompt = callArgs.contents[0]?.parts[0]?.text ?? "";
      const keys = Array.from(prompt.matchAll(/Trial Key: ([^\n]+)/g)).map(
        (match) => match[1] ?? "",
      );
      return {
        text: JSON.stringify(
          keys.filter(Boolean).map((key) => ({
            trialKey: key,
            decision: "Potential Fit",
            rationale: "Test rationale",
            matched_criteria: [],
            missing_information: [],
            relevance_score: 80,
          })),
        ),
      };
    });

    await runner.runCanonical({
      patientId,
      contextSummary: "Patient has intrahepatic cholangiocarcinoma.",
      language: "en",
      assessmentLimit: 10,
    });

    const matches = await context.db
      .select()
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));

    const subtypeMatch = matches.find(
      (match) => match.nctId === "NCTSUBTYPEMATCH",
    );
    const subtypeMiss = matches.find(
      (match) => match.nctId === "NCTSUBTYPEMISS",
    );

    expect(subtypeMatch?.rankingScore).toBeDefined();
    expect(subtypeMiss?.rankingScore).toBeDefined();
    expect(subtypeMatch?.rankingScore).toBeGreaterThan(
      subtypeMiss?.rankingScore ?? 0,
    );
  });

  it("correctly scores trials with heavy weighting for biomarkers", async () => {
    const patientId = "patient-scoring-test";

    // Create user to satisfy FK
    await context.db.insert(user).values({
      id: patientId,
      email: "scoring@example.com",
      name: "Scoring User",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    // 1. Mock LLM Response for Search Terms
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        condition: "Lung Cancer",
        conditionKeywords: [],
        biomarkers: ["KRAS"],
        location: "United States",
        keywords: [],
        mutationKeywords: ["KRAS"],
        demographics: { sex: "female", minAge: 60, maxAge: 70 },
      }),
    });

    // 2. Mock ClinicalTrials.gov API response with 2 trials
    // Trial A: Matches Condition + KRAS (Biomarker) -> High Score
    // Trial B: Matches Condition only -> Lower Score
    const mockTrialsResponse = {
      studies: [
        {
          protocolSection: {
            identificationModule: {
              nctId: "NCT001",
              officialTitle: "Lung Cancer Study with KRAS",
            },
            statusModule: { overallStatus: "RECRUITING" },
            eligibilityModule: {
              eligibilityCriteria: "Inclusion: Patients with KRAS mutation.",
              sex: "FEMALE",
            },
            conditionsModule: { conditions: ["Lung Cancer"] },
            contactsLocationsModule: {
              locations: [{ country: "United States" }],
            },
          },
        },
        {
          protocolSection: {
            identificationModule: {
              nctId: "NCT002",
              officialTitle: "General Lung Cancer Study",
            },
            statusModule: { overallStatus: "RECRUITING" },
            eligibilityModule: {
              eligibilityCriteria: "Inclusion: Patients with Lung Cancer.",
              sex: "FEMALE",
            },
            conditionsModule: { conditions: ["Lung Cancer"] },
            contactsLocationsModule: {
              locations: [{ country: "United States" }],
            },
          },
        },
      ],
    };

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => mockTrialsResponse,
    });

    // 3. Mock LLM Response for Eligibility Assessment (called for each trial)
    // We just return "Potential Fit" for both so the ranking depends on the heuristic score
    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        decision: "Potential Fit",
        rationale: "Test rationale",
        matched_criteria: [],
        missing_information: [],
      }),
    });

    await runner.runCanonical({
      patientId,
      contextSummary: "Patient context",
      language: "en",
    });

    // 4. Check DB for Ranking Scores
    const matches = await context.db
      .select()
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));

    const matchA = matches.find((m) => m.nctId === "NCT001");
    const matchB = matches.find((m) => m.nctId === "NCT002");

    expect(matchA).toBeDefined();
    expect(matchB).toBeDefined();

    // Match A (Biomarker match) should have a higher score than Match B (Condition only)
    // Note: Ranking score is a composite of Decision (LLM) + FitScore (Heuristic).
    // Since LLM decision is same, the difference comes from FitScore.
    expect(matchA?.rankingScore).toBeGreaterThan(matchB?.rankingScore ?? 0);
  });

  it("applies exact variant bonus when variant token matches trial text", async () => {
    const patientId = "patient-variant-bonus-test";

    await context.db.insert(user).values({
      id: patientId,
      email: "variant@example.com",
      name: "Variant User",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        condition: "Melanoma",
        conditionKeywords: [],
        biomarkers: [],
        location: "United States",
        keywords: [],
        mutationKeywords: ["BRAF", "BRAF-V600E"],
        demographics: {},
      }),
    });

    const mockTrialsResponse = {
      studies: [
        {
          protocolSection: {
            identificationModule: {
              nctId: "NCTVARIANT",
              officialTitle: "Melanoma Study for BRAF V600E",
            },
            statusModule: { overallStatus: "RECRUITING" },
            eligibilityModule: {
              eligibilityCriteria: "Inclusion: Melanoma with BRAF V600E.",
            },
            conditionsModule: { conditions: ["Melanoma"] },
            contactsLocationsModule: {
              locations: [{ country: "United States" }],
            },
          },
        },
        {
          protocolSection: {
            identificationModule: {
              nctId: "NCTGENERIC",
              officialTitle: "Melanoma Study for BRAF mutation",
            },
            statusModule: { overallStatus: "RECRUITING" },
            eligibilityModule: {
              eligibilityCriteria: "Inclusion: Melanoma with BRAF mutation.",
            },
            conditionsModule: { conditions: ["Melanoma"] },
            contactsLocationsModule: {
              locations: [{ country: "United States" }],
            },
          },
        },
      ],
    };

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => mockTrialsResponse,
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: "{}",
    });

    await runner.runCanonical({
      patientId,
      contextSummary: "Patient has melanoma with BRAF V600E mutation.",
      language: "en",
    });

    const matches = await context.db
      .select()
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));

    const variantMatch = matches.find((match) => match.nctId === "NCTVARIANT");
    const genericMatch = matches.find((match) => match.nctId === "NCTGENERIC");

    expect(variantMatch).toBeDefined();
    expect(genericMatch).toBeDefined();

    const variantCriteria = JSON.parse(variantMatch?.matchedCriteria ?? "[]");
    const genericCriteria = JSON.parse(genericMatch?.matchedCriteria ?? "[]");

    expect(variantCriteria).not.toContain("Variant: V600E");
    expect(genericCriteria).not.toContain("Variant: V600E");
    expect(variantMatch?.rankingScore).toBeGreaterThan(
      genericMatch?.rankingScore ?? 0,
    );
  });

  it("passes moderate-length context without truncation", async () => {
    // Verifies that context under MAX_CONTEXT_CHARS (50k) is passed in full
    const patientId = "patient-context-test";

    // Create user to satisfy FK
    await context.db.insert(user).values({
      id: patientId,
      email: "context@example.com",
      name: "Context User",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    const longContext = "A".repeat(5000); // 5k chars, well under 50k limit

    // Mock LLM to just return empty search terms, but we spy on the call
    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        condition: "Test",
        conditionKeywords: [],
        biomarkers: [],
        location: "US",
        keywords: [],
        mutationKeywords: [],
        demographics: {},
      }),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({ studies: [] }),
    });

    await runner.runCanonical({
      patientId,
      contextSummary: longContext,
    });

    // Verify the first call to generateContent (extractSearchTerms) contained the full text
    const callArgs = mockGenerateContent.mock.calls[0]?.[0] as {
      contents: { parts: { text: string }[] }[];
      config: {
        abortSignal?: AbortSignal;
        httpOptions?: { timeout?: number };
      };
    };
    const sentPrompt = callArgs?.contents[0]?.parts[0]?.text ?? "";

    expect(sentPrompt).toContain(longContext);
    expect(sentPrompt.length).toBeGreaterThan(5000);
    expect(callArgs.config.abortSignal).toBeInstanceOf(AbortSignal);
    expect(callArgs.config.httpOptions?.timeout).toBe(
      TRIAL_MATCHER_MODEL_TIMEOUT_MS,
    );
  });

  it("includes prior guideline analysis in search term prompts", async () => {
    const patientId = "patient-guideline-seed";

    await context.db.insert(user).values({
      id: patientId,
      email: "guideline-seed@example.com",
      name: "Guideline Seed User",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    mockGenerateContent.mockResolvedValueOnce({
      text: JSON.stringify({
        condition: "Lung Cancer",
        conditionKeywords: [],
        biomarkers: ["EGFR"],
        location: "US",
        keywords: [],
        mutationKeywords: ["EGFR"],
        demographics: {},
      }),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({ studies: [] }),
    });

    await runner.runCanonical({
      patientId,
      contextSummary: "Patient has metastatic lung cancer.",
      contextHash: "ctx-guideline-seed",
      guidelineSeed: "guideline-supported treatment path",
    });

    const callArgs = mockGenerateContent.mock.calls[0]?.[0] as {
      contents: { parts: { text: string }[] }[];
    };
    const sentPrompt = callArgs?.contents[0]?.parts[0]?.text ?? "";

    expect(sentPrompt).toContain("<derived_guideline_context>");
    expect(sentPrompt).toContain("guideline-supported treatment path");
  });

  it("respects location overrides even without the strict toggle", async () => {
    const patientId = "patient-location-filter";

    await context.db.insert(user).values({
      id: patientId,
      email: "location@example.com",
      name: "Location User",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        condition: "Lung Cancer",
        conditionKeywords: [],
        biomarkers: [],
        location: "United States",
        keywords: [],
        mutationKeywords: [],
        demographics: {},
      }),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        studies: [
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTLOCATION",
                officialTitle: "Trial in California",
              },
              statusModule: { overallStatus: "RECRUITING" },
              eligibilityModule: { eligibilityCriteria: "Criteria" },
              conditionsModule: { conditions: ["Lung Cancer"] },
              contactsLocationsModule: {
                locations: [{ city: "Los Angeles", state: "California" }],
              },
            },
          },
        ],
      }),
    });

    await runner.runCanonical({
      patientId,
      contextSummary: "Patient prefers New York",
      language: "en",
      searchOverrides: { location: "New York" },
    });

    const matches = await context.db
      .select()
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));

    expect(matches).toHaveLength(1);
    const missingInformation = JSON.parse(
      matches[0]?.missingInformation ?? "[]",
    );
    expect(missingInformation).not.toContain("Location preference: New York");
  });

  it("does not enforce a US fallback when no location preference is available", async () => {
    const patientId = "patient-no-location-fallback";

    await context.db.insert(user).values({
      id: patientId,
      email: "no-location-fallback@example.com",
      name: "No Location Fallback User",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    mockGenerateContent
      .mockResolvedValueOnce({
        text: JSON.stringify({
          condition: "Lung Cancer",
          conditionKeywords: [],
          biomarkers: [],
          location: "",
          keywords: [],
          mutationKeywords: [],
          demographics: {},
        }),
      })
      .mockResolvedValueOnce({ text: "[]" });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        studies: [
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTGERMANY",
                officialTitle: "Trial in Germany",
              },
              statusModule: { overallStatus: "RECRUITING" },
              eligibilityModule: { eligibilityCriteria: "Criteria" },
              conditionsModule: { conditions: ["Lung Cancer"] },
              contactsLocationsModule: {
                locations: [{ city: "Berlin", country: "Germany" }],
              },
            },
          },
        ],
      }),
    });

    await runner.runCanonical({
      patientId,
      contextSummary: "Patient summary without explicit geography.",
      language: "en",
      strictLocation: true,
    });

    const matches = await context.db
      .select()
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));

    expect(matches).toHaveLength(1);
    const missingInformation = JSON.parse(
      matches[0]?.missingInformation ?? "[]",
    ) as string[];
    expect(
      missingInformation.some((item) => item.startsWith("Location preference")),
    ).toBe(false);
  });

  it("supports non-US country location preferences", async () => {
    const patientId = "patient-country-location-preference";

    await context.db.insert(user).values({
      id: patientId,
      email: "country-location@example.com",
      name: "Country Location User",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    mockGenerateContent
      .mockResolvedValueOnce({
        text: JSON.stringify({
          condition: "Lung Cancer",
          conditionKeywords: [],
          biomarkers: [],
          location: "",
          keywords: [],
          mutationKeywords: [],
          demographics: {},
        }),
      })
      .mockResolvedValueOnce({ text: "[]" });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        studies: [
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTCANADA",
                officialTitle: "Trial in Toronto",
              },
              statusModule: { overallStatus: "RECRUITING" },
              eligibilityModule: { eligibilityCriteria: "Criteria" },
              conditionsModule: { conditions: ["Lung Cancer"] },
              contactsLocationsModule: {
                locations: [
                  { city: "Toronto", state: "Ontario", country: "Canada" },
                ],
              },
            },
          },
          {
            protocolSection: {
              identificationModule: {
                nctId: "NCTUNITEDSTATES",
                officialTitle: "Trial in California",
              },
              statusModule: { overallStatus: "RECRUITING" },
              eligibilityModule: { eligibilityCriteria: "Criteria" },
              conditionsModule: { conditions: ["Lung Cancer"] },
              contactsLocationsModule: {
                locations: [
                  {
                    city: "Los Angeles",
                    state: "California",
                    country: "United States",
                  },
                ],
              },
            },
          },
        ],
      }),
    });

    await runner.runCanonical({
      patientId,
      contextSummary: "Patient summary",
      language: "en",
      searchOverrides: { location: "Canada" },
    });

    const matches = await context.db
      .select()
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));

    expect(matches).toHaveLength(2);
    const canadaMatch = matches.find((match) => match.nctId === "NCTCANADA");
    const usMatch = matches.find((match) => match.nctId === "NCTUNITEDSTATES");
    expect(canadaMatch).toBeDefined();
    expect(usMatch).toBeDefined();

    const canadaMissing = JSON.parse(
      canadaMatch?.missingInformation ?? "[]",
    ) as string[];
    const usMissing = JSON.parse(
      usMatch?.missingInformation ?? "[]",
    ) as string[];

    expect(
      canadaMissing.some((item) => item.startsWith("Location preference")),
    ).toBe(false);
    expect(usMissing).not.toContain("Location preference: Canada");
    expect(canadaMatch?.rankingScore ?? 0).toBeGreaterThan(
      usMatch?.rankingScore ?? 0,
    );
  });

  it("caches search terms per override combination", async () => {
    const patientId = "patient-override-cache";

    await context.db.insert(user).values({
      id: patientId,
      email: "override@example.com",
      name: "Override User",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        condition: "Glioblastoma",
        conditionKeywords: [],
        biomarkers: [],
        location: "Chicago",
        keywords: [],
        mutationKeywords: [],
        demographics: {},
      }),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({ studies: [] }),
    });

    const baseInput = {
      patientId,
      contextSummary: "Patient summary",
      language: "en",
    } as const;

    await runner.runCanonical({
      ...baseInput,
      searchOverrides: { location: "Boston" },
    });
    await runner.runCanonical({
      ...baseInput,
      searchOverrides: { location: "Boston" },
    });
    await runner.runCanonical({
      ...baseInput,
      searchOverrides: { location: "Seattle" },
    });

    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
  });

  it("continues when the LLM cache fails", async () => {
    const patientId = "patient-cache-failure";

    await context.db.insert(user).values({
      id: patientId,
      email: "cache-failure@example.com",
      name: "Cache Failure User",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      role: "patient",
    });

    const cache = {
      read: vi.fn(async () => {
        throw new Error("cache read failure");
      }),
      write: vi.fn(async () => {
        throw new Error("cache write failure");
      }),
    } as unknown as EncryptedLlmCache;

    const engineWithCache = new TrialMatcherEngine(
      mockClient,
      context.db,
      mockLogger,
      undefined,
      cache,
    );

    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        condition: "Lung Cancer",
        conditionKeywords: [],
        biomarkers: [],
        location: "United States",
        keywords: [],
        mutationKeywords: [],
        demographics: {},
      }),
    });

    (global.fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({ studies: [] }),
    });

    await expect(
      new TrialMatchPhaseRunner(engineWithCache).runCanonical({
        patientId,
        contextSummary: "Patient summary",
        language: "en",
      }),
    ).resolves.toBe(0);

    expect(cache.read).toHaveBeenCalled();
    expect(cache.write).toHaveBeenCalled();
  });

  it("upserts duplicate NCT entries and removes stale matches", async () => {
    const patientId = "patient-nct-upsert";
    const now = new Date();
    type InsertClinicalTrialMatch = typeof clinicalTrialMatches.$inferInsert;

    await context.db.insert(user).values({
      id: patientId,
      email: "nct-upsert@example.com",
      name: "NCT Upsert User",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
      role: "patient",
    });

    await context.db.insert(clinicalTrialMatches).values([
      {
        id: "existing-upsert-id",
        patientId,
        nctId: "NCTUPSERT",
        trialTitle: "Existing Trial",
        trialStatus: "Recruiting",
        location: "United States",
        decision: "Potential Fit",
        rankingScore: 40,
        rationale: "old rationale",
        matchedCriteria: "[]",
        missingInformation: "[]",
        contextHash: "ctx-new",
        matchedAt: new Date(now.getTime() - 60_000),
        createdAt: new Date(now.getTime() - 60_000),
      },
      {
        id: "stale-trial-id",
        patientId,
        nctId: "NCTSTALE",
        trialTitle: "Stale Trial",
        trialStatus: "Recruiting",
        location: "United States",
        decision: "Potential Fit",
        rankingScore: 35,
        rationale: "stale rationale",
        matchedCriteria: "[]",
        missingInformation: "[]",
        contextHash: "ctx-new",
        matchedAt: new Date(now.getTime() - 120_000),
        createdAt: new Date(now.getTime() - 120_000),
      },
    ]);

    const replaceMatches = (
      engine as unknown as {
        replaceTrialMatches: (
          patientId: string,
          records: InsertClinicalTrialMatch[],
        ) => Promise<void>;
      }
    ).replaceTrialMatches;

    await replaceMatches.call(engine, patientId, [
      {
        id: "incoming-low-id",
        patientId,
        nctId: "nctupsert",
        trialTitle: "Incoming Lower Trial",
        trialStatus: "Recruiting",
        location: "United States",
        decision: "Likely Eligible",
        rankingScore: 60,
        rationale: "lower score duplicate",
        matchedCriteria: "[]",
        missingInformation: "[]",
        contextHash: "ctx-new",
        matchedAt: new Date(now.getTime() - 10_000),
        createdAt: new Date(now.getTime() - 10_000),
      },
      {
        id: "incoming-high-id",
        patientId,
        nctId: "NCTUPSERT",
        trialTitle: "Incoming High Trial",
        trialStatus: "Recruiting",
        location: "United States",
        decision: "Likely Eligible",
        rankingScore: 95,
        rationale: "higher score duplicate",
        matchedCriteria: '["EGFR mutation"]',
        missingInformation: "[]",
        contextHash: "ctx-new",
        matchedAt: now,
        createdAt: now,
      },
      {
        id: "incoming-keep-id",
        patientId,
        nctId: "NCTKEEP",
        trialTitle: "Incoming Keep Trial",
        trialStatus: "Recruiting",
        location: "United States",
        decision: "Potential Fit",
        rankingScore: 70,
        rationale: "keep this trial",
        matchedCriteria: "[]",
        missingInformation: "[]",
        contextHash: "ctx-new",
        matchedAt: now,
        createdAt: now,
      },
    ]);

    const matches = await context.db
      .select()
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));

    expect(matches).toHaveLength(2);
    expect(
      matches.every((match) => match.nctId === match.nctId.toUpperCase()),
    ).toBe(true);
    expect(matches.some((match) => match.nctId === "NCTSTALE")).toBe(false);

    const upsertedMatch = matches.find((match) => match.nctId === "NCTUPSERT");
    expect(upsertedMatch).toBeDefined();
    expect(upsertedMatch?.id).toBe("incoming-high-id");
    expect(upsertedMatch?.trialTitle).toBe("Incoming High Trial");
    expect(upsertedMatch?.rankingScore).toBe(95);
    expect(upsertedMatch?.contextHash).toBe("ctx-new");

    const keptMatch = matches.find((match) => match.nctId === "NCTKEEP");
    expect(keptMatch).toBeDefined();
    expect(keptMatch?.id).toBe("incoming-keep-id");
  });

  it("preserves existing matches when replacement insert fails", async () => {
    const patientId = "patient-replace-failure";
    const now = new Date();
    type InsertClinicalTrialMatch = typeof clinicalTrialMatches.$inferInsert;

    await context.db.insert(user).values({
      id: patientId,
      email: "replace-failure@example.com",
      name: "Replace Failure User",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
      role: "patient",
    });

    await context.db.insert(clinicalTrialMatches).values({
      id: "existing-preserved-id",
      patientId,
      nctId: "NCTPRESERVE",
      trialTitle: "Existing Preserved Trial",
      trialStatus: "Recruiting",
      location: "United States",
      decision: "Potential Fit",
      rankingScore: 42,
      rationale: "existing rationale",
      matchedCriteria: "[]",
      missingInformation: "[]",
      contextHash: "ctx-old",
      matchedAt: now,
      createdAt: now,
    });

    const failingDb = Object.create(context.db) as typeof context.db;
    failingDb.insert = vi.fn(() => {
      throw new Error("simulated insert failure");
    }) as typeof context.db.insert;
    const engineWithFailingInsert = new TrialMatcherEngine(
      mockClient,
      failingDb,
      mockLogger,
    );

    const replaceMatches = (
      engineWithFailingInsert as unknown as {
        replaceTrialMatches: (
          patientId: string,
          records: InsertClinicalTrialMatch[],
        ) => Promise<void>;
      }
    ).replaceTrialMatches;

    await expect(
      replaceMatches.call(engineWithFailingInsert, patientId, [
        {
          id: "incoming-id",
          patientId,
          nctId: "NCTINCOMING",
          trialTitle: "Incoming Trial",
          trialStatus: "Recruiting",
          location: "United States",
          decision: "Likely Eligible",
          rankingScore: 95,
          rationale: "incoming rationale",
          matchedCriteria: "[]",
          missingInformation: "[]",
          contextHash: "ctx-new",
          matchedAt: now,
          createdAt: now,
        },
      ]),
    ).rejects.toThrow("simulated insert failure");

    const matches = await context.db
      .select()
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));

    expect(matches).toHaveLength(1);
    expect(matches[0]?.id).toBe("existing-preserved-id");
    expect(matches[0]?.nctId).toBe("NCTPRESERVE");
  });

  it("allows non-strict location mismatches to continue to LLM assessment", () => {
    const trial: ClinicalTrial = {
      nct_id: "NCTLOCATION",
      title: "Location Flex Trial",
      status: "Recruiting",
      statusKey: "recruiting",
      location: "Toronto, Ontario, Canada",
      eligibility_criteria: "Adults with solid tumors.",
    };
    const searchTerms: TrialSearchTerms = {
      condition: "Lung Cancer",
      biomarkers: [],
      location: "Boston, Massachusetts, United States",
      conditionKeywords: ["Lung Cancer"],
      keywords: ["Lung Cancer"],
      mutationKeywords: [],
      negativeKeywords: [],
      demographics: {},
    };

    const evaluatePreAssessment = (
      engine as unknown as {
        evaluatePreAssessment: (
          trial: ClinicalTrial,
          searchTerms: TrialSearchTerms,
          strictLocation: boolean,
        ) => { allowAssessment: boolean; reasons: string[] };
      }
    ).evaluatePreAssessment;

    expect(
      evaluatePreAssessment.call(engine, trial, searchTerms, false),
    ).toEqual({
      allowAssessment: true,
      reasons: [],
    });
    expect(
      evaluatePreAssessment.call(engine, trial, searchTerms, true),
    ).toEqual({
      allowAssessment: false,
      reasons: ["Location preference: Boston, Massachusetts, United States"],
    });
  });

  it("maps ClinicalTrials.gov phase, sponsor, and multi-site locations", () => {
    const mapStudyToTrial = (
      engine as unknown as {
        mapStudyToTrial: (study: unknown, originTag?: string) => ClinicalTrial;
      }
    ).mapStudyToTrial;

    const trial = mapStudyToTrial.call(
      engine,
      {
        protocolSection: {
          identificationModule: {
            nctId: "NCTFIELDS",
            briefTitle: "Mapped Fields Trial",
          },
          statusModule: { overallStatus: "RECRUITING" },
          designModule: {
            phases: ["PHASE1", "PHASE2"],
            studyType: "INTERVENTIONAL",
            designInfo: { primaryPurpose: "TREATMENT" },
          },
          sponsorCollaboratorsModule: {
            leadSponsor: { name: "Mapped Sponsor" },
          },
          eligibilityModule: {
            eligibilityCriteria: "Adults with solid tumors.",
            sex: "ALL",
          },
          contactsLocationsModule: {
            locations: [
              {
                facility: "Boston Center",
                city: "Boston",
                state: "Massachusetts",
                country: "United States",
              },
              {
                facility: "Toronto Center",
                city: "Toronto",
                state: "Ontario",
                country: "Canada",
              },
            ],
          },
          conditionsModule: { conditions: ["Solid Tumor"] },
        },
      },
      "mapped-fields",
    );

    expect(trial.phase).toBe("Phase 1/Phase 2");
    expect(trial.sponsor).toBe("Mapped Sponsor");
    expect(trial.location).toContain("Boston, Massachusetts, United States");
    expect(trial.location).toContain("Toronto, Ontario, Canada");
  });

  it("replaces large match sets without exceeding SQLite variable limits", async () => {
    const patientId = "patient-bulk-replace";
    const now = new Date();
    type InsertClinicalTrialMatch = typeof clinicalTrialMatches.$inferInsert;

    await context.db.insert(user).values({
      id: patientId,
      email: "bulk@example.com",
      name: "Bulk User",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
      role: "patient",
    });

    const buildRecord = (
      id: string,
      title: string,
    ): InsertClinicalTrialMatch => ({
      id,
      patientId,
      nctId: `${id}-nct`,
      trialTitle: title,
      trialStatus: "Recruiting",
      location: "United States",
      decision: "Not Assessed",
      rankingScore: 0,
      rationale: "rationale",
      matchedCriteria: "[]",
      missingInformation: "[]",
      contextHash: "ctx",
      matchedAt: now,
      createdAt: now,
    });

    const existingRecords = Array.from({ length: 120 }, (_, index) =>
      buildRecord(`old-${index}`, `Old Trial ${index}`),
    );
    await context.db.insert(clinicalTrialMatches).values(existingRecords);

    const newRecords = Array.from({ length: 100 }, (_, index) =>
      buildRecord(`new-${index}`, `New Trial ${index}`),
    );

    const replaceMatches = (
      engine as unknown as {
        replaceTrialMatches: (
          patientId: string,
          records: InsertClinicalTrialMatch[],
        ) => Promise<void>;
      }
    ).replaceTrialMatches;

    await replaceMatches.call(engine, patientId, newRecords);

    const matches = await context.db
      .select({ id: clinicalTrialMatches.id })
      .from(clinicalTrialMatches)
      .where(eq(clinicalTrialMatches.patientId, patientId));

    expect(matches).toHaveLength(newRecords.length);
    expect(matches.every((match) => match.id.startsWith("new-"))).toBe(true);
  });
});
