import type { GoogleGenAI } from "@google/genai";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { WorkerLogger } from "~/../workers/shared/logger";
import { TrialMatcherEngine } from "~/../workers/trial-matcher/engine";
import { clinicalTrialMatches, user } from "~/lib/database/schema";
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

  beforeEach(async () => {
    context = await createTestContext({ seed: false });
    engine = new TrialMatcherEngine(mockClient, context.db, mockLogger);

    // Reset mocks
    mockGenerateContent.mockReset();
    mockLoggerInfo.mockReset();
    mockLoggerWarn.mockReset();
    mockLoggerError.mockReset();

    global.fetch = vi.fn();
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

    // 3. Run matchTrials
    await engine.matchTrials({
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

    await engine.matchTrials({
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

    await engine.matchTrials({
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

    expect(variantCriteria).toContain("Variant: V600E");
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

    await engine.matchTrials({
      patientId,
      contextSummary: longContext,
    });

    // Verify the first call to generateContent (extractSearchTerms) contained the full text
    const callArgs = mockGenerateContent.mock.calls[0]?.[0] as {
      contents: { parts: { text: string }[] }[];
    };
    const sentPrompt = callArgs?.contents[0]?.parts[0]?.text ?? "";

    expect(sentPrompt).toContain(longContext);
    expect(sentPrompt.length).toBeGreaterThan(5000);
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

    await engine.matchTrials({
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
    expect(missingInformation).toContain("Location preference: New York");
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

    await engine.matchTrials({
      ...baseInput,
      searchOverrides: { location: "Boston" },
    });
    await engine.matchTrials({
      ...baseInput,
      searchOverrides: { location: "Boston" },
    });
    await engine.matchTrials({
      ...baseInput,
      searchOverrides: { location: "Seattle" },
    });

    expect(mockGenerateContent).toHaveBeenCalledTimes(2);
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
