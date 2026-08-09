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
const mockGenerateText = vi.fn();
const mockCreateGoogleGenerativeAI = vi.fn();
const mockMetricRecord = vi.fn();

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
    record: mockMetricRecord,
  }),
}));

vi.mock("@ai-sdk/google", () => ({
  createGoogleGenerativeAI: mockCreateGoogleGenerativeAI,
}));

vi.mock("ai", () => ({
  convertToModelMessages: (messages: unknown) => messages,
  generateText: mockGenerateText,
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
    mockCreateGoogleGenerativeAI.mockReturnValue((model: string) => ({
      provider: "google",
      model,
    }));
    mockGenerateText.mockResolvedValue({
      text: "Discuss the available information with your licensed care team.",
      usage: {
        promptTokens: 20,
        completionTokens: 10,
        totalTokens: 30,
      },
      finishReason: "stop",
    });
  });

  async function seedChatPatient(name = "Resilience Patient") {
    const { db } = context;
    const now = new Date("2026-05-30T12:00:00.000Z");
    const patientId = randomUUID();
    const sessionId = randomUUID();
    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name,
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
      actorId: patientId,
      actorRole: "patient",
      audience: "private",
      sessionType: "patient",
      status: "active",
      contextVersion: 1,
      startedAt: now,
      lastActiveAt: now,
      archivedAt: null,
    });
    await db.insert(patientContextSnapshots).values({
      id: randomUUID(),
      patientId,
      snapshotLevel: "patient",
      inputHash: `ctx-${patientId}`,
      documentIds: "[]",
      documentCount: 0,
      summary: "# Patient Context Snapshot",
      metadata: null,
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    mockRequireUser.mockResolvedValue({
      user: { id: patientId, role: "patient", name },
    });
    return { patientId, sessionId };
  }

  function chatRequest(sessionId: string, id: string, text: string) {
    return new Request("https://polaris.test/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sessionId,
        messages: [
          {
            id,
            role: "user",
            parts: [{ type: "text", text }],
          },
        ],
      }),
    });
  }

  it("uses the current verified snapshot and excludes stale prior AI reports", async () => {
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
      documentIds: JSON.stringify([]),
      documentCount: 0,
      summary: "# Patient Context Snapshot\n\nStage IV lung adenocarcinoma.",
      metadata: null,
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    await db.insert(guidelineAnalysisRuns).values({
      id: randomUUID(),
      patientId,
      guidelineId: "nccn_nsclc_v1",
      audience: "patient",
      snapshotId,
      contextHash: "ctx-guideline",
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
      contextHash: "ctx-second",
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
      contextHash: "ctx-trials",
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
      agent: "gemini-3.6-flash",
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
      patientSnapshotId: null,
      userQuery: "EGFR resistance options",
      status: "completed",
      totalRounds: 3,
      currentRound: 3,
      biomarkerContext: "EGFR exon 19 deletion",
      fullReport: "Research report summarizes MARIPOSA and resistance options.",
      pdfKey: null,
      citationCount: 7,
      model: "gemini-3.6-flash",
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

    const systemPrompt = mockGenerateText.mock.calls[0]?.[0]?.system;

    expect(systemPrompt).toContain("Current Patient Context");
    expect(systemPrompt).toContain("Stage IV lung adenocarcinoma");
    expect(systemPrompt).not.toContain("Additional Clinical Intelligence");
    expect(systemPrompt).not.toContain("Guideline analysis says EGFR therapy");
    expect(systemPrompt).not.toContain(
      "Second opinion recommends a toxicity review",
    );
    expect(systemPrompt).not.toContain("Internal clinician-only phrasing");
    expect(systemPrompt).not.toContain("NCT00000001");
    expect(systemPrompt).not.toContain("MARIPOSA");
    expect(systemPrompt).not.toContain("Context Patient");
  });

  it("records PHI-free usage even when a generated draft is rejected", async () => {
    const { db } = context;
    const now = new Date("2026-05-30T12:00:00.000Z");
    const patientId = randomUUID();
    const sessionId = randomUUID();
    const snapshotId = randomUUID();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Jane Doe",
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
    await db.insert(patientContextSnapshots).values({
      id: snapshotId,
      patientId,
      snapshotLevel: "patient",
      inputHash: "ctx-rejected-output",
      documentIds: "[]",
      documentCount: 0,
      summary: "# Patient Context Snapshot",
      metadata: null,
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    mockRequireUser.mockResolvedValue({
      user: { id: patientId, role: "patient", name: "Jane Doe" },
    });
    mockGenerateText.mockResolvedValueOnce({
      text: "You should stop taking warfarin today for Jane Doe.",
      usage: {
        promptTokens: 21,
        completionTokens: 9,
        totalTokens: 30,
      },
      finishReason: "stop",
    });

    const response = (await action({
      request: new Request("https://polaris.test/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sessionId,
          messages: [
            {
              id: "unsafe-output-turn",
              role: "user",
              parts: [{ type: "text", text: "What should I discuss?" }],
            },
          ],
        }),
      }),
      context: { cloudflare: { env: context.env } },
    } as never)) as {
      data: { code?: string };
      init: ResponseInit | null;
    };

    expect(response.init?.status).toBe(422);
    expect(response.data.code).toBe("assistant_output_rejected");
    const usageCalls = mockMetricRecord.mock.calls.filter(
      ([name]) => name === "llm.usage",
    );
    expect(usageCalls).toHaveLength(1);
    expect(usageCalls[0]?.[1]).toMatchObject({
      dims: {
        provider: "google",
        feature: "assistant.chat",
        status: "succeeded",
      },
      values: {
        requestTokens: 21,
        responseTokens: 9,
        totalTokens: 30,
        callCount: 1,
      },
    });
    const serialized = JSON.stringify(usageCalls[0]?.[1]);
    expect(serialized).not.toContain("warfarin");
    expect(serialized).not.toContain("Jane Doe");
    expect(usageCalls[0]?.[1]).not.toHaveProperty("error");
    expect(usageCalls[0]?.[1]?.requestId).toBeUndefined();
    expect(usageCalls[0]?.[1]?.traceId).toBeUndefined();
    expect(
      mockMetricRecord.mock.calls.some(([name]) => name === "gemini.call"),
    ).toBe(false);

    mockGenerateText.mockResolvedValueOnce({
      text: "Please discuss the question with your licensed care team.",
      usage: {
        promptTokens: 18,
        completionTokens: 8,
        totalTokens: 26,
      },
      finishReason: "stop",
    });
    const retryResponse = (await action({
      request: new Request("https://polaris.test/api/chat", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          sessionId,
          messages: [
            {
              id: "unsafe-output-turn",
              role: "user",
              parts: [{ type: "text", text: "What should I discuss?" }],
            },
          ],
        }),
      }),
      context: { cloudflare: { env: context.env } },
    } as never)) as Response;

    expect(retryResponse.status).toBe(200);
    expect(await retryResponse.text()).toContain("licensed care team");
    expect(mockGenerateText).toHaveBeenCalledTimes(2);
    const storedTurns = await db.query.assistantMessages.findMany({
      where: (message, { eq }) => eq(message.sessionId, sessionId),
    });
    expect(
      storedTurns.filter((message) => message.role === "user"),
    ).toHaveLength(1);
    expect(
      storedTurns.filter((message) => message.role === "assistant"),
    ).toHaveLength(1);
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
    expect(mockGenerateText).not.toHaveBeenCalled();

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

  it("never replays an old answer for a reused id with a new acute prompt", async () => {
    const { db } = context;
    const { patientId, sessionId } = await seedChatPatient();
    mockGenerateText.mockResolvedValueOnce({
      text: "Please discuss your visit questions with your licensed care team.",
      usage: {
        promptTokens: 20,
        completionTokens: 10,
        totalTokens: 30,
      },
      finishReason: "stop",
    });

    const first = (await action({
      request: chatRequest(
        sessionId,
        "reused-turn",
        "What should I discuss at my visit?",
      ),
      context: { cloudflare: { env: context.env } },
    } as never)) as Response;
    expect(first.status).toBe(200);

    const acuteText = "I cannot breathe and have severe chest pain.";
    const acute = (await action({
      request: chatRequest(sessionId, "reused-turn", acuteText),
      context: { cloudflare: { env: context.env } },
    } as never)) as Response;
    expect(acute.status).toBe(200);
    expect(acute.headers.get("x-polaris-safety-status")).toBe("escalated");
    const acuteResponse = await acute.text();
    expect(acuteResponse).toContain("emergency");
    expect(acuteResponse).not.toContain("visit questions");
    expect(mockGenerateText).toHaveBeenCalledTimes(1);

    const replay = (await action({
      request: chatRequest(sessionId, "reused-turn", acuteText),
      context: { cloudflare: { env: context.env } },
    } as never)) as Response;
    expect(replay.status).toBe(200);
    expect(replay.headers.get("x-polaris-turn-status")).toBe("replayed");
    expect(await replay.text()).toBe(acuteResponse);
    expect(mockGenerateText).toHaveBeenCalledTimes(1);

    const messages = await db.query.assistantMessages.findMany({
      where: (message, { eq }) => eq(message.sessionId, sessionId),
    });
    expect(messages.filter((message) => message.role === "user")).toHaveLength(
      2,
    );
    const replies = messages.filter((message) => message.role === "assistant");
    expect(replies).toHaveLength(2);
    for (const reply of replies) {
      const metadata = JSON.parse(reply.metadata ?? "{}") as Record<
        string,
        unknown
      >;
      expect(metadata.parentUserMessageId).toEqual(expect.any(String));
    }

    const [usage] = await db.query.assistantUsageDaily.findMany({
      where: (row, { eq }) => eq(row.patientId, patientId),
    });
    expect(usage?.prompts).toBe(2);
    expect(usage?.responses).toBe(2);
  });

  it("replays the exact linked reply when distinct turns finish out of order", async () => {
    const { sessionId } = await seedChatPatient();
    type GenerationResult = {
      text: string;
      usage: {
        promptTokens: number;
        completionTokens: number;
        totalTokens: number;
      };
      finishReason: string;
    };
    const pending: Array<(result: GenerationResult) => void> = [];
    mockGenerateText.mockImplementation(
      () =>
        new Promise<GenerationResult>((resolve) => {
          pending.push(resolve);
        }),
    );

    const firstPromise = action({
      request: chatRequest(sessionId, "turn-a", "Question A"),
      context: { cloudflare: { env: context.env } },
    } as never) as Promise<Response>;
    await vi.waitFor(() => expect(pending).toHaveLength(1));

    const secondPromise = action({
      request: chatRequest(sessionId, "turn-b", "Question B"),
      context: { cloudflare: { env: context.env } },
    } as never) as Promise<Response>;
    await vi.waitFor(() => expect(pending).toHaveLength(2));

    pending[0]?.({
      text: "Please discuss answer A with your licensed care team.",
      usage: {
        promptTokens: 20,
        completionTokens: 10,
        totalTokens: 30,
      },
      finishReason: "stop",
    });
    const first = await firstPromise;
    expect(first.status).toBe(200);

    pending[1]?.({
      text: "Please discuss answer B with your licensed care team.",
      usage: {
        promptTokens: 20,
        completionTokens: 10,
        totalTokens: 30,
      },
      finishReason: "stop",
    });
    const second = await secondPromise;
    expect(second.status).toBe(200);

    const replay = (await action({
      request: chatRequest(sessionId, "turn-b", "Question B"),
      context: { cloudflare: { env: context.env } },
    } as never)) as Response;
    expect(replay.status).toBe(200);
    expect(replay.headers.get("x-polaris-turn-status")).toBe("replayed");
    expect(await replay.text()).toContain("answer B");
    expect(mockGenerateText).toHaveBeenCalledTimes(2);
  });

  it("logs only stable PHI-free fields when generation fails", async () => {
    const { sessionId } = await seedChatPatient("Private Patient");
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    mockGenerateText.mockRejectedValueOnce(
      new Error("Private Patient takes warfarin"),
    );

    try {
      const result = (await action({
        request: chatRequest(sessionId, "failed-turn", "Private prompt"),
        context: { cloudflare: { env: context.env } },
      } as never)) as unknown as { init?: { status?: number } };
      expect(result.init?.status).toBe(500);
      expect(consoleError).toHaveBeenCalledWith(
        "Chat API request failed",
        expect.objectContaining({
          failureCode: "assistant_generation_failed",
          stage: "generation",
        }),
      );
      const serializedLogs = JSON.stringify(consoleError.mock.calls);
      expect(serializedLogs).not.toContain("Private Patient");
      expect(serializedLogs).not.toContain("warfarin");
      expect(serializedLogs).not.toContain("Private prompt");
    } finally {
      consoleError.mockRestore();
    }
  });
});
