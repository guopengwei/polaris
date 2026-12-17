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
import { readAssistantTurn } from "~/lib/assistant/turn-stream";

import {
  analysisLineage,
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
  trialMatchingJobs,
  user,
} from "~/lib/database/schema";

import { seedLineageDocumentWithInsights } from "./utils/analysis-lineage-fixtures";
import { createTestContext } from "./utils/test-env";

const mockRequireUser = vi.fn();
const mockResolveRequestLanguage = vi.fn();
const mockResolveEffectiveAiLanguageResolution = vi.fn();
const mockStreamText = vi.fn();
const mockCreateGoogleGenerativeAI = vi.fn();
const mockGoogleSearch = vi.fn();
const mockEnsureLatestSnapshot = vi.fn();

vi.mock("~/lib/services/patient-workspace-access-request.server", () => ({
  requirePatientWorkspaceCapability: vi.fn(),
}));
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
      stream: modelStream("ok", "stop"),
    });
    mockEnsureLatestSnapshot.mockResolvedValue(null);
  });

  it.each([
    ["patient", "true"],
    ["patient", "false"],
    ["caregiver_support", "true"],
    ["caregiver_support", "false"],
  ] as const)(
    "streams %s with Deep Search %s, no tools and only current clinical artifacts",
    async (role, flag) => {
      Object.assign(context.env, { GROUNDED_EVIDENCE_V1_DEEP_SEARCH: flag });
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
      const actorId = role === "patient" ? patientId : randomUUID();
      if (actorId !== patientId)
        await db.insert(user).values({
          id: actorId,
          email: `${actorId}@example.test`,
          name: "Caregiver",
          role,
          emailVerified: true,
          createdAt: now,
          updatedAt: now,
        });
      await db.insert(assistantSessions).values({
        id: sessionId,
        patientId,
        actorId,
        sessionType: role === "patient" ? "patient" : "careteam",
        status: "active",
        contextVersion: 1,
        startedAt: now,
        lastActiveAt: now,
        archivedAt: null,
      });
      const ref = (documentId: string, jobId: string) => ({
        documentId,
        documentInsightId: jobId,
        sourceJobId: jobId,
      });
      const path = ref("path-doc", "path-B");
      const current = ref("genomics-doc", "genomics-B");
      const obsolete = ref("genomics-doc", "genomics-A");
      for (const { documentId, sourceJobId } of [path, current]) {
        await seedLineageDocumentWithInsights(db, {
          patientId,
          documentId,
          olderInsightJobId: sourceJobId.replace("-B", "-A"),
          latestInsightJobId: sourceJobId,
          at: now,
        });
      }
      await db.insert(patientContextSnapshots).values({
        id: snapshotId,
        patientId,
        snapshotLevel: "patient",
        inputHash: "ctx-snapshot",
        documentIds: JSON.stringify([
          "path-doc",
          "genomics-doc",
          ...Array.from({ length: 148 }, (_, i) => `synthetic-doc-${i}`),
        ]),
        documentCount: 150,
        summary: "# Patient Context Snapshot\n\nStage IV lung adenocarcinoma.",
        metadata: JSON.stringify({
          sourceInsights: [
            path,
            current,
            obsolete,
            ...Array.from({ length: 148 }, (_, i) =>
              ref(`synthetic-doc-${i}`, `job-${i}`),
            ),
          ],
        }),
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
      const publishedId = randomUUID();
      await db.insert(trialMatchingJobs).values({
        id: publishedId,
        patientId,
        requestedBy: patientId,
        snapshotId,
        contextHash: "ctx-snapshot",
        status: "completed",
        completedAt: now,
        createdAt: now,
        updatedAt: now,
        matchCount: 1,
      });
      await db.insert(clinicalTrialMatches).values({
        id: randomUUID(),
        patientId,
        nctId: "NCT99999999",
        trialTitle: "Unpublished study",
        decision: "Unknown",
        rankingScore: 100,
        contextHash: "ctx-snapshot",
        matchedAt: now,
        createdAt: now,
        resultSetId: randomUUID(),
      });
      await db.insert(clinicalTrialMatches).values({
        resultSetId: publishedId,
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
      for (const [i, inputs] of [
        [path, current],
        [path, obsolete],
        [path],
        [],
        [path, obsolete, current],
      ].entries()) {
        const reportId = randomUUID();
        const completedAt = new Date(now.getTime() + 1000 * i);
        await db.insert(molecularTumorBoardReports).values({
          id: reportId,
          patientId,
          pathologyDocumentId: "path-doc",
          genomicsDocumentId: "genomics-doc",
          inputHash: `ctx-molecular-${i}`,
          status: "completed",
          agent: "gemini-4-hydrogen",
          language: "en",
          promptVersion: 5,
          reportMarkdown: i
            ? `Obsolete interpretation ${i}`
            : "Molecular report highlights EGFR exon 19 deletion and MET amplification monitoring.",
          pdfKey: null,
          lastError: null,
          metadata: null,
          startedAt: now,
          completedAt,
          createdAt: now,
          updatedAt: now,
        });
        for (const input of inputs)
          await db.insert(analysisLineage).values({
            ...input,
            id: randomUUID(),
            patientId,
            analysisType: "molecular_tumor_board",
            analysisRunId: reportId,
            contextHash: `ctx-molecular-${i}`,
            createdAt: now,
          });
      }
      await db.insert(deepSearchReports).values({
        id: randomUUID(),
        patientId,
        patientSnapshotId: snapshotId,
        userQuery: "EGFR resistance options",
        status: "completed",
        totalRounds: 3,
        currentRound: 3,
        biomarkerContext: "EGFR exon 19 deletion",
        fullReport:
          "Research report summarizes MARIPOSA and resistance options.",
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
          id: actorId,
          role,
          name: "Context Patient",
        },
      });

      const reply = await action({
        request: new Request("https://polaris.test/api/chat", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            sessionId,
            patientId,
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

      expect(
        await readAssistantTurn(reply as Response, "msg-1", () => {}),
      ).toBe("complete");
      const systemPrompt = mockStreamText.mock.calls[0]?.[0]?.system;
      const tools = mockStreamText.mock.calls[0]?.[0]?.tools;

      expect(mockGoogleSearch).not.toHaveBeenCalled();
      expect(tools).toBeUndefined();
      expect(systemPrompt).not.toContain("Obsolete interpretation");
      expect(systemPrompt).toContain("Molecular report highlights");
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
      expect(systemPrompt).not.toContain("NCT99999999");
      expect(systemPrompt).toContain("Molecular Results");
      expect(systemPrompt).toContain("EGFR exon 19 deletion");
      expect(systemPrompt).toContain("Research Results");
      expect(systemPrompt).toContain("MARIPOSA");
    },
  );

  async function makeChat() {
    const patientId = randomUUID();
    const sessionId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.test`,
      name: "Fixture",
      role: "patient",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(assistantSessions).values({
      id: sessionId,
      patientId,
      sessionType: "patient",
      status: "active",
      contextVersion: 1,
      startedAt: now,
      lastActiveAt: now,
    });
    mockRequireUser.mockResolvedValue({
      user: { id: patientId, role: "patient", name: "Fixture" },
    });
    return {
      patientId,
      sessionId,
      async send(id: string, prompt = "A test question") {
        return (await action({
          request: new Request("https://polaris.test/api/chat", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              sessionId,
              messages: [
                { id, role: "user", parts: [{ type: "text", text: prompt }] },
              ],
            }),
          }),
          context: { cloudflare: { env: context.env } },
        } as never)) as Response;
      },
    };
  }

  it.each(["length", "content-filter", "interrupted", "abort", "error"])(
    "persists %s as incomplete and excludes both sides of the turn",
    async (reason) => {
      const { send, patientId, sessionId } = await makeChat();
      mockStreamText.mockReturnValueOnce({
        stream: modelStream("Partial answer", reason),
      });
      const response = await send("first");
      expect(await readAssistantTurn(response, "first", () => {})).toBe(
        "incomplete",
      );
      const { getAssistantThreadMessages } = await import(
        "~/lib/services/assistant-workspace.server"
      );
      const rows = await getAssistantThreadMessages(patientId, sessionId);
      expect(rows[1]).toMatchObject({
        content: "Partial answer",
        responseState: "incomplete",
        operationId: "first",
      });
      const second = await send("second", "Second question");
      expect(await readAssistantTurn(second, "second", () => {})).toBe(
        "complete",
      );
      const contextText = JSON.stringify(
        mockStreamText.mock.calls[1]?.[0]?.messages,
      );
      expect(contextText).not.toContain("Partial answer");
      expect(contextText).not.toContain("A test question");
      expect(contextText).toContain("Second question");
    },
  );

  it("replays a durable receipt, rejects changed input, and never recounts the same turn", async () => {
    const { send } = await makeChat();
    const first = await send("same");
    const firstBody = await first.text();
    const replay = await send("same");
    expect(await replay.text()).toBe(firstBody);
    expect((await send("same", "A changed question")).status).toBe(409);
    expect(mockStreamText).toHaveBeenCalledOnce();
    expect(await context.db.query.assistantMessages.findMany()).toHaveLength(2);
    expect(
      await context.db.query.assistantUsageDaily.findFirst(),
    ).toMatchObject({ prompts: 1, responses: 1 });
    expect(
      await context.db.query.assistantRateLimits.findFirst(),
    ).toMatchObject({ used: 1 });
  });

  it("settles a pre-stream context failure without repeating or charging the turn twice", async () => {
    const { send } = await makeChat();
    mockEnsureLatestSnapshot.mockRejectedValueOnce(
      new Error("synthetic read failure"),
    );
    expect(await send("context-failure")).toMatchObject({
      init: { status: 500 },
    });
    expect(
      await readAssistantTurn(
        await send("context-failure"),
        "context-failure",
        () => {},
      ),
    ).toBe("incomplete");
    expect(mockStreamText).not.toHaveBeenCalled();
    expect(await context.db.query.assistantMessages.findMany()).toHaveLength(2);
    expect(
      await context.db.query.assistantUsageDaily.findFirst(),
    ).toMatchObject({
      prompts: 1,
      responses: 0,
    });
  });

  it("does not rerun a turn whose receipt is still pending", async () => {
    const { send } = await makeChat();
    let release!: () => void;
    const wait = new Promise<void>((resolve) => {
      release = resolve;
    });
    mockStreamText.mockReturnValueOnce({
      stream: (async function* () {
        await wait;
        yield* modelStream("delayed", "stop");
      })(),
    });
    const first = await send("pending");
    try {
      expect((await send("pending")).status).toBe(409);
      expect(mockStreamText).toHaveBeenCalledOnce();
    } finally {
      release();
    }
    expect(await readAssistantTurn(first, "pending", () => {})).toBe(
      "complete",
    );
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

async function* modelStream(text: string, finishReason: string) {
  yield { type: "text-delta", text };
  if (finishReason === "interrupted") return;
  if (finishReason === "abort" || finishReason === "error") {
    yield { type: finishReason };
    return;
  }
  yield {
    type: "finish",
    finishReason,
    totalUsage: { inputTokens: 100, outputTokens: 20, totalTokens: 120 },
  };
}
