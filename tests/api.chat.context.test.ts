import { randomUUID } from "node:crypto";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  assistantMessages,
  assistantRateLimits,
  assistantSessions,
  assistantUsageDaily,
  clinicalTrialMatches,
  deepSearchReports,
  guidelineAnalysisRuns,
  molecularTumorBoardReports,
  patientContextSnapshots,
  patientProfiles,
  secondOpinionReports,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

const mockRequireUser = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockResolveEffectiveAiLanguageResolution = vi.fn();
const mockStreamText = vi.fn();
const mockCreateGoogleGenerativeAI = vi.fn();
const mockGoogleSearch = vi.fn();
const mockEnsureLatestSnapshot = vi.fn();

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: mockRequireUser,
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: mockResolveRequestLanguage,
}));

vi.mock("~/lib/i18n/effective-language.server", () => ({
  resolveEffectiveAiLanguageResolution:
    mockResolveEffectiveAiLanguageResolution,
}));

vi.mock("@workers/shared/metrics", () => ({
  createMetricsDispatcher: () => ({
    record: vi.fn(),
  }),
}));

vi.mock("@ai-sdk/google", () => ({
  createGoogleGenerativeAI: mockCreateGoogleGenerativeAI,
}));

vi.mock("ai", () => ({
  convertToModelMessages: (messages: unknown) => messages,
  streamText: mockStreamText,
}));

vi.mock("~/lib/services/patient-context.server", () => ({
  ensureLatestSnapshot: mockEnsureLatestSnapshot,
}));

describe("chat API model context", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let action: typeof import("~/routes/api/chat").action;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    ({ action } = await import("~/routes/api/chat"));
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    vi.clearAllMocks();
    const { db } = context;
    await db.delete(assistantRateLimits).run();
    await db.delete(assistantUsageDaily).run();
    await db.delete(assistantMessages).run();
    await db.delete(assistantSessions).run();
    await db.delete(clinicalTrialMatches).run();
    await db.delete(deepSearchReports).run();
    await db.delete(molecularTumorBoardReports).run();
    await db.delete(secondOpinionReports).run();
    await db.delete(guidelineAnalysisRuns).run();
    await db.delete(patientContextSnapshots).run();
    await db.delete(patientProfiles).run();
    await db.delete(user).run();

    mockResolveRequestLanguage.mockResolvedValue({
      language: "en",
      source: "default",
    });
    mockResolveEffectiveAiLanguageResolution.mockResolvedValue({
      language: "en",
      requestLanguage: "en",
      requestSource: "default",
      storedPreference: null,
      effectiveSource: "default",
    });
    mockGoogleSearch.mockReturnValue({ type: "provider-defined" });
    mockCreateGoogleGenerativeAI.mockReturnValue(
      Object.assign(
        (model: string) => ({
          provider: "google",
          model,
        }),
        { tools: { googleSearch: mockGoogleSearch } },
      ),
    );
    mockStreamText.mockReturnValue({
      toTextStreamResponse: () => new Response("ok"),
    });
    mockEnsureLatestSnapshot.mockResolvedValue(null);
  });

  it("adds available clinical intelligence artifacts to the LLM system prompt", async () => {
    const { db } = context;
    const now = new Date("2026-05-30T12:00:00.000Z");
    const patientId = randomUUID();
    const sessionId = randomUUID();
    const snapshotId = randomUUID();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Context Patient",
      preferredLanguage: "en",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(patientProfiles).values({
      patientId,
      preferredName: "Context Patient",
      preferredLanguage: "en",
      dateOfBirth: null,
      primaryDiagnosis: "Stage IV lung adenocarcinoma",
      diagnosisStage: "Stage IV",
      careFacility: null,
      oncologyLead: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(assistantSessions).values({
      id: sessionId,
      patientId,
      sessionType: "patient",
      status: "active",
      contextVersion: 1,
      startedAt: now,
      lastActiveAt: now,
      archivedAt: null,
    });
    await db.insert(patientContextSnapshots).values({
      id: snapshotId,
      patientId,
      snapshotLevel: "patient",
      inputHash: "ctx-snapshot",
      documentIds: JSON.stringify(["path-doc", "genomics-doc"]),
      documentCount: 2,
      summary: "# Patient Context Snapshot\n\nStage IV lung adenocarcinoma.",
      metadata: null,
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    const [activeSnapshot] = await db
      .select()
      .from(patientContextSnapshots)
      .limit(1);
    mockEnsureLatestSnapshot.mockResolvedValue(activeSnapshot ?? null);
    await db.insert(guidelineAnalysisRuns).values({
      id: randomUUID(),
      patientId,
      guidelineId: "nccn_nsclc_v1",
      audience: "patient",
      snapshotId,
      contextHash: "ctx-snapshot",
      language: "en",
      summary: "Guideline summary text",
      sections: null,
      analysis: JSON.stringify({
        executiveSummary: "Guideline analysis says EGFR therapy is aligned.",
        overallAssessment: "Current care aligns with NCCN NSCLC guidance.",
        complianceScore: 88,
        recommendations: ["Confirm osimertinib sequencing."],
        gaps: ["Brain MRI timing is unclear."],
      }),
      pdfKey: null,
      status: "completed",
      currentStage: "completed",
      model: "test-model",
      latencyMs: 100,
      metadata: null,
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(secondOpinionReports).values({
      id: randomUUID(),
      analysisRunId: null,
      patientId,
      guidelineId: "nccn_nsclc_v1",
      contextHash: "ctx-snapshot",
      questionHash: "question-second",
      language: "en",
      questions: JSON.stringify(["What else should we ask?"]),
      report: JSON.stringify({
        executiveSummary: "Second opinion recommends a toxicity review.",
        actionPlan: ["Ask about rash management."],
        candidAssessment: "Internal clinician-only phrasing.",
      }),
      pdfKey: null,
      status: "completed",
      currentStage: "completed",
      model: "test-model",
      latencyMs: 100,
      metadata: null,
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(clinicalTrialMatches).values({
      id: randomUUID(),
      patientId,
      nctId: "NCT00000001",
      trialTitle: "EGFR lung cancer trial",
      phase: "Phase II",
      trialStatus: "Recruiting",
      sponsor: "Trial Sponsor",
      location: "Boston, United States",
      decision: "Potential match",
      rankingScore: 91,
      rationale: "Matches EGFR exon 19 deletion.",
      matchedCriteria: JSON.stringify(["EGFR exon 19 deletion"]),
      missingInformation: JSON.stringify(["ECOG status"]),
      contextHash: "ctx-snapshot",
      matchedAt: now,
      createdAt: now,
    });
    await db.insert(molecularTumorBoardReports).values({
      id: randomUUID(),
      patientId,
      pathologyDocumentId: "path-doc",
      genomicsDocumentId: "genomics-doc",
      inputHash: "ctx-molecular",
      status: "completed",
      agent: "gemini-4-hydrogen",
      language: "en",
      promptVersion: 5,
      reportMarkdown:
        "Molecular report highlights EGFR exon 19 deletion and MET amplification monitoring.",
      pdfKey: null,
      lastError: null,
      metadata: null,
      startedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(deepSearchReports).values({
      id: randomUUID(),
      patientId,
      patientSnapshotId: snapshotId,
      userQuery: "EGFR resistance options",
      status: "completed",
      totalRounds: 3,
      currentRound: 3,
      biomarkerContext: "EGFR exon 19 deletion",
      fullReport: "Research report summarizes MARIPOSA and resistance options.",
      pdfKey: null,
      citationCount: 7,
      model: "gemini-4-hydrogen",
      metadata: null,
      startedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    mockRequireUser.mockResolvedValue({
      user: {
        id: patientId,
        role: "patient",
        name: "Context Patient",
      },
    });

    await action({
      request: new Request("https://polaris.test/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sessionId,
          messages: [
            {
              id: "msg-1",
              role: "user",
              parts: [{ type: "text", text: "What should I ask my doctor?" }],
            },
          ],
        }),
      }),
      context: { cloudflare: { env: context.env } },
    } as never);

    const systemPrompt = mockStreamText.mock.calls[0]?.[0]?.system;
    const tools = mockStreamText.mock.calls[0]?.[0]?.tools;

    expect(mockGoogleSearch).toHaveBeenCalledWith({});
    expect(tools).toEqual({
      google_search: { type: "provider-defined" },
    });
    expect(systemPrompt).toContain("Current Patient Context");
    expect(systemPrompt).toContain("Additional Clinical Intelligence");
    expect(systemPrompt).toContain("Guideline Analysis");
    expect(systemPrompt).toContain("Guideline analysis says EGFR therapy");
    expect(systemPrompt).toContain("Second Opinion");
    expect(systemPrompt).toContain(
      "Second opinion recommends a toxicity review",
    );
    expect(systemPrompt).not.toContain("Internal clinician-only phrasing");
    expect(systemPrompt).toContain("Trial Search Results");
    expect(systemPrompt).toContain("NCT00000001");
    expect(systemPrompt).toContain("Molecular Results");
    expect(systemPrompt).toContain("EGFR exon 19 deletion");
    expect(systemPrompt).toContain("Research Results");
    expect(systemPrompt).toContain("MARIPOSA");
  });

  it("bypasses the model and persists a fixed escalation for acute risk", async () => {
    const { db } = context;
    const now = new Date("2026-05-30T12:00:00.000Z");
    const patientId = randomUUID();
    const sessionId = randomUUID();
    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Safety Patient",
      preferredLanguage: "en",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(assistantSessions).values({
      id: sessionId,
      patientId,
      sessionType: "patient",
      status: "active",
      contextVersion: 1,
      startedAt: now,
      lastActiveAt: now,
      archivedAt: null,
    });
    mockRequireUser.mockResolvedValue({
      user: { id: patientId, role: "patient", name: "Safety Patient" },
    });

    const response = (await action({
      request: new Request("https://polaris.test/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sessionId,
          messages: [
            {
              id: "urgent-message",
              role: "user",
              parts: [
                {
                  type: "text",
                  text: "I am on chemotherapy and have a fever of 101 F with chills",
                },
              ],
            },
          ],
        }),
      }),
      context: { cloudflare: { env: context.env } },
    } as never)) as Response;

    expect(response.status).toBe(200);
    expect(response.headers.get("x-polaris-safety-status")).toBe("escalated");
    expect(await response.text()).toContain("Call your local emergency number");
    expect(mockStreamText).not.toHaveBeenCalled();

    const storedMessages = await db.query.assistantMessages.findMany({
      where: (message, { eq }) => eq(message.sessionId, sessionId),
      orderBy: (message, { asc }) => [asc(message.createdAt)],
    });
    expect(storedMessages).toHaveLength(2);
    expect(storedMessages[1]?.metadata).toContain(
      "deterministic-acute-risk-router",
    );
    expect(storedMessages[1]?.metadata).toContain("oncology_fever");
  });
});
