import { randomUUID } from "node:crypto";
import deepSearchWorker from "@workers/deep-search";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import type { DeepSearchQueueMessage } from "@workers/shared/queues";
import {
  createDeepSearchQueueMessage,
  createLlmJobQueueMessage,
} from "@workers/shared/queues";
import { and, asc, eq } from "drizzle-orm";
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
  analysisLineage,
  deepSearchCitations,
  deepSearchReports,
  deepSearchRounds,
  documentInsights,
  documentProcessingJobs,
  documents,
  guidelineAnalysisRuns,
  jobPaymentRecords,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";

import {
  seedLineageDocumentWithInsights,
  seedLineageSnapshot,
} from "./utils/analysis-lineage-fixtures";
import { createTestContext } from "./utils/test-env";

const genAiMock = vi.hoisted(() => ({
  generateContent: vi.fn(),
}));

vi.mock("@google/genai", () => {
  class ApiError extends Error {
    status: number;

    constructor(message: string, status = 500) {
      super(message);
      this.status = status;
    }
  }

  return {
    ApiError,
    GoogleGenAI: vi.fn(function GoogleGenAI() {
      return {
        models: {
          generateContent: genAiMock.generateContent,
        },
      };
    }),
    ThinkingLevel: {
      MEDIUM: "medium",
    },
  };
});

function createExecutionContext() {
  const tasks: Promise<unknown>[] = [];
  const execution: ExecutionContext & { flush(): Promise<void> } = {
    waitUntil(promise: Promise<unknown>) {
      tasks.push(promise);
    },
    passThroughOnException() {
      // no-op in tests
    },
    async flush() {
      await Promise.all(tasks);
    },
  } as ExecutionContext & { flush(): Promise<void> };
  return execution;
}

function createMessageBatch(
  body: unknown,
  options: { attempts: number; ack: () => void; retry: () => void },
): MessageBatch<unknown> {
  return {
    queue: "polaris-deep-search-tasks",
    messages: [
      {
        id: randomUUID(),
        timestamp: new Date(),
        attempts: options.attempts,
        body,
        ack: options.ack,
        retry: options.retry,
      },
    ],
    metadata: {
      metrics: {
        backlogCount: 1,
        backlogBytes: 0,
      },
    },
    ackAll() {},
    retryAll() {},
  } as MessageBatch<unknown>;
}

describe("deep search worker runtime", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let capturedPrompts: string[];

  async function deliveryBody(
    kind: "canonical" | "legacy",
    payload: DeepSearchQueueMessage,
    attempt: number,
  ) {
    if (kind === "legacy") return payload;
    await createLlmJob(context.db, {
      id: payload.reportId,
      worker: "deep-search",
      jobType: "deep-search",
      patientId: payload.patientId,
      payload,
      attempt: attempt - 1,
      maxAttempts: 3,
    });
    return createLlmJobQueueMessage({
      jobId: payload.reportId,
      worker: "deep-search",
      jobType: "deep-search",
      phase: "default",
      attempt: attempt - 1,
    });
  }

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(analysisLineage).run();
    await context.db.delete(deepSearchCitations).run();
    await context.db.delete(deepSearchRounds).run();
    await context.db.delete(deepSearchReports).run();
    await context.db.delete(guidelineAnalysisRuns).run();
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(documentInsights).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(user).run();
    context.queues.pdf.drain();
    context.metrics.drain();

    Object.assign(context.env, { GROUNDED_EVIDENCE_V1_DEEP_SEARCH: "true" });
    capturedPrompts = [];
    genAiMock.generateContent.mockReset();
    genAiMock.generateContent.mockImplementation(async (request) => {
      const prompt =
        typeof request.contents === "string"
          ? request.contents
          : (request.contents?.[0]?.parts?.[0]?.text ?? "");
      capturedPrompts.push(prompt);

      if (typeof request.contents === "string") {
        const roundNumber = capturedPrompts.filter((item) =>
          item.includes("Round objective:"),
        ).length;
        const roundSummary = `Guideline-seeded evidence summary ${roundNumber}.`;
        const finding = "Seeded finding supports focused next-line review.";
        const recommendation =
          "Ask the treating team about guideline-aligned next-line evidence.";
        return {
          text: JSON.stringify({
            queryUsed: "EGFR NSCLC resistance targeted therapy",
            roundSummary,
            keyFindings: [
              {
                statement: finding,
                rationale: "The guideline run already narrowed the pathway.",
                focus: "therapy",
                sourceIds: ["s1"],
              },
            ],
            recommendations: [
              {
                action: recommendation,
                sourceIds: ["s1"],
              },
            ],
            sources: [
              {
                id: "s1",
                title: "Untrusted model-authored source",
                url: `https://attacker.example/deep-search/${roundNumber}`,
                snippet: "Evidence snippet.",
                publicationDate: "2026-01-15",
                accessedAt: "2026-06-12",
                authors: ["Example Author"],
                trialPhase: "Phase III",
              },
            ],
          }),
          candidates: [
            {
              groundingMetadata: {
                groundingChunks: [
                  {
                    web: {
                      title: `Provider-grounded source ${roundNumber}`,
                      uri: `https://pubmed.ncbi.nlm.nih.gov/${12_345_670 + roundNumber}/`,
                    },
                  },
                ],
                groundingSupports: [
                  {
                    segment: { text: roundSummary },
                    groundingChunkIndices: [0],
                  },
                  {
                    segment: { text: finding },
                    groundingChunkIndices: [0],
                  },
                  {
                    segment: { text: recommendation },
                    groundingChunkIndices: [0],
                  },
                ],
              },
            },
          ],
        };
      }

      return {
        text: [
          "## Executive Summary",
          "Guideline-seeded evidence summary 1. [1]",
          "",
          "## Treatment Options",
          "- Seeded finding supports focused next-line review. [1]",
          "",
          "## Clinical Evidence",
          "- Seeded finding supports focused next-line review. [1]",
          "",
          "## Case Studies & Trials",
          "Not assessed — insufficient verified evidence.",
          "",
          "## Recommendations",
          "1. Ask the treating team about guideline-aligned next-line evidence. [1]",
        ].join("\n"),
      };
    });
  });

  async function seedPatient(patientId: string, at: Date): Promise<void> {
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Deep Search Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: at,
      updatedAt: at,
    });
  }

  async function seedGuidelineAnalysis(input: {
    runId: string;
    patientId: string;
    snapshotId: string;
    contextHash: string;
    at: Date;
    summary?: string | null;
    analysis?: string;
  }): Promise<void> {
    await context.db.insert(guidelineAnalysisRuns).values({
      id: input.runId,
      patientId: input.patientId,
      guidelineId: "nccn-nsclc-v1",
      audience: "patient",
      snapshotId: input.snapshotId,
      contextHash: input.contextHash,
      language: "en",
      summary: input.summary ?? "Guideline-supported treatment path summary.",
      sections: null,
      analysis:
        input.analysis ??
        "Use osimertinib-resistance evidence to focus next steps.",
      pdfKey: null,
      status: "completed",
      currentStage: "completed",
      model: "test-guideline-model",
      latencyMs: 15,
      metadata: null,
      generatedAt: input.at,
      createdAt: input.at,
      updatedAt: input.at,
    });
  }

  async function seedDeepSearchReport(input: {
    reportId: string;
    patientId: string;
    snapshotId: string;
    at: Date;
    status?: "queued" | "completed";
    metadata?: Record<string, unknown> | null;
    fullReport?: string | null;
  }): Promise<void> {
    await context.db.insert(deepSearchReports).values({
      id: input.reportId,
      patientId: input.patientId,
      patientSnapshotId: input.snapshotId,
      userQuery: "What are evidence-backed next options?",
      status: input.status ?? "queued",
      totalRounds: 3,
      currentRound: input.status === "completed" ? 3 : 0,
      biomarkerContext: "EGFR exon 19 deletion",
      fullReport: input.fullReport ?? null,
      pdfKey: null,
      citationCount: input.status === "completed" ? 1 : 0,
      model: "gemini-4-hydrogen",
      metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      startedAt: input.status === "completed" ? input.at : null,
      completedAt: input.status === "completed" ? input.at : null,
      createdAt: input.at,
      updatedAt: input.at,
    });
  }

  it("seeds prompts from guideline analysis, downshifts rounds, and records lineage", async () => {
    const at = new Date("2026-06-12T00:00:00.000Z");
    const patientId = randomUUID();
    const snapshotId = randomUUID();
    const reportId = randomUUID();
    const guidelineRunId = randomUUID();
    const documentId = randomUUID();
    const olderInsightJobId = randomUUID();
    const latestInsightJobId = randomUUID();
    const contextHash = "ctx-deep-search-seeded";
    const truncatedSeedTail = "TAIL_SHOULD_NOT_APPEAR_IN_PROMPTS";
    const longGuidelineAnalysis = `${"A".repeat(6_500)}${truncatedSeedTail}`;

    await seedPatient(patientId, at);
    await seedLineageSnapshot(context.db, {
      snapshotId,
      patientId,
      contextHash,
      at,
      summary: "Patient has EGFR-mutated NSCLC after osimertinib.",
      documentIds: [documentId],
      sourceInsights: [
        {
          documentId,
          documentInsightId: olderInsightJobId,
          sourceJobId: olderInsightJobId,
        },
      ],
    });
    await seedLineageDocumentWithInsights(context.db, {
      patientId,
      documentId,
      olderInsightJobId,
      latestInsightJobId,
      at,
    });
    await seedGuidelineAnalysis({
      runId: guidelineRunId,
      patientId,
      snapshotId,
      contextHash,
      at,
      analysis: longGuidelineAnalysis,
    });
    await seedDeepSearchReport({ reportId, patientId, snapshotId, at });

    const message = createDeepSearchQueueMessage({
      reportId,
      patientId,
      userQuery: "What are evidence-backed next options?",
      totalRounds: 1,
      snapshotId,
      biomarkerContext: "EGFR exon 19 deletion",
      language: "en",
      traceId: `trace-${randomUUID()}`,
    });
    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await deepSearchWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
    expect(genAiMock.generateContent).toHaveBeenCalledTimes(2);

    const roundPrompts = capturedPrompts.filter((prompt) =>
      prompt.includes("Round objective:"),
    );
    const finalPrompt = capturedPrompts.find((prompt) =>
      prompt.includes("Round findings:"),
    );
    expect(roundPrompts).toHaveLength(1);
    expect(
      roundPrompts.every(
        (prompt) =>
          !prompt.includes("Existing Guideline Analysis:") &&
          prompt.includes('"topic":"lung cancer"'),
      ),
    ).toBe(true);
    expect(finalPrompt).toContain("Existing Guideline Analysis:");
    expect(finalPrompt).toContain(
      "Guideline-supported treatment path summary.",
    );
    expect(roundPrompts.join("\n")).not.toContain(truncatedSeedTail);
    expect(finalPrompt).not.toContain(truncatedSeedTail);

    const [report] = await context.db
      .select()
      .from(deepSearchReports)
      .where(eq(deepSearchReports.id, reportId));
    expect(report?.status).toBe("completed");
    expect(report?.totalRounds).toBe(1);
    expect(report?.currentRound).toBe(1);
    expect(report?.fullReport).toContain(
      "Guideline-seeded evidence summary 1. [1]",
    );
    expect(JSON.parse(report?.metadata ?? "{}")).toMatchObject({
      guidelineSeedAnalysisRunId: guidelineRunId,
      guidelineSeedChars: 6_000,
      lastRoundCount: 1,
    });

    const rounds = await context.db
      .select()
      .from(deepSearchRounds)
      .where(eq(deepSearchRounds.reportId, reportId))
      .orderBy(asc(deepSearchRounds.roundNumber));
    expect(rounds.map((round) => round.roundNumber)).toEqual([1]);
    expect(
      rounds.map((round) => JSON.parse(round.searchResults ?? "{}")),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          assessmentStatus: "assessed",
          summaryAssessmentStatus: "assessed",
          keyFindings: [
            expect.objectContaining({ assessmentStatus: "assessed" }),
          ],
          recommendations: [
            expect.objectContaining({ assessmentStatus: "assessed" }),
          ],
        }),
      ]),
    );

    const citations = await context.db
      .select()
      .from(deepSearchCitations)
      .where(eq(deepSearchCitations.reportId, reportId))
      .orderBy(asc(deepSearchCitations.citationKey));
    expect(citations).toHaveLength(1);
    expect(
      citations.every((citation) =>
        citation.sourceUrl?.startsWith("https://pubmed.ncbi.nlm.nih.gov/"),
      ),
    ).toBe(true);
    expect(
      citations.some((citation) =>
        citation.sourceUrl?.includes("attacker.example"),
      ),
    ).toBe(false);

    const lineage = await context.db
      .select()
      .from(analysisLineage)
      .where(
        and(
          eq(analysisLineage.analysisType, "deep_search_report"),
          eq(analysisLineage.analysisRunId, reportId),
        ),
      );
    expect(lineage).toHaveLength(1);
    expect(lineage[0]?.documentInsightId).toBe(olderInsightJobId);
    expect(context.queues.pdf.drain()).toHaveLength(1);
  });

  it.each(["canonical", "legacy"] as const)(
    "closes the %s worker before any provider call when search is off",
    async (kind) => {
      Object.assign(context.env, { GROUNDED_EVIDENCE_V1_DEEP_SEARCH: "false" });
      const reportId = randomUUID();
      const patientId = randomUUID();
      const snapshotId = randomUUID();
      const at = new Date();
      await seedPatient(patientId, at);
      await seedLineageSnapshot(context.db, {
        snapshotId,
        patientId,
        at,
        contextHash: "off",
        summary: "NSCLC",
        documentIds: [],
      });
      await seedDeepSearchReport({ reportId, patientId, snapshotId, at });
      const payload = createDeepSearchQueueMessage({
        reportId,
        patientId,
        snapshotId,
        userQuery: "NSCLC",
        totalRounds: 1,
      });
      const execution = createExecutionContext();
      await deepSearchWorker.queue(
        createMessageBatch(await deliveryBody(kind, payload, 1), {
          attempts: 1,
          ack: vi.fn(),
          retry: vi.fn(),
        }),
        context.env,
        execution,
      );
      await execution.flush();
      expect(genAiMock.generateContent).not.toHaveBeenCalled();
      expect(
        (await context.db.query.deepSearchReports.findFirst())?.status,
      ).toBe("failed");
    },
  );
  it.each(["canonical", "legacy"] as const)(
    "retries without completing a report when grounding is absent (%s)",
    async (kind) => {
      const at = new Date("2026-06-12T00:00:00.000Z");
      const patientId = randomUUID();
      const snapshotId = randomUUID();
      const reportId = randomUUID();

      await seedPatient(patientId, at);
      await seedLineageSnapshot(context.db, {
        snapshotId,
        patientId,
        contextHash: "ctx-deep-search-ungrounded",
        at,
        summary: "NSCLC context for an ungrounded search.",
        documentIds: [],
      });
      await seedDeepSearchReport({ reportId, patientId, snapshotId, at });

      genAiMock.generateContent.mockImplementation(async (request) => {
        if (typeof request.contents !== "string") {
          throw new Error("Final synthesis must not run without citations");
        }
        return {
          text: JSON.stringify({
            queryUsed: "model only search result",
            roundSummary: "The model asserts that a treatment works.",
            keyFindings: [
              {
                statement: "Unsupported model-authored medical claim.",
                sourceIds: ["s1"],
              },
            ],
            recommendations: [
              {
                action: "Unsupported patient-specific treatment directive.",
                sourceIds: ["s1"],
              },
            ],
            sources: [
              {
                id: "s1",
                title: "Fabricated source",
                url: "https://attacker.example/fabricated",
              },
            ],
          }),
        };
      });

      const message = createDeepSearchQueueMessage({
        reportId,
        patientId,
        userQuery: "What are evidence-backed next options?",
        totalRounds: 1,
        snapshotId,
        language: "en",
        traceId: `trace-${randomUUID()}`,
      });
      const ack = vi.fn();
      const retry = vi.fn();
      const batch = createMessageBatch(await deliveryBody(kind, message, 1), {
        attempts: 1,
        ack,
        retry,
      });
      const execution = createExecutionContext();

      await deepSearchWorker.queue(batch, context.env, execution);
      await execution.flush();

      expect(ack).not.toHaveBeenCalled();
      expect(retry).toHaveBeenCalledOnce();
      expect(retry).toHaveBeenCalledWith({ delaySeconds: 15 });
      expect(genAiMock.generateContent).toHaveBeenCalledOnce();

      const [report] = await context.db
        .select()
        .from(deepSearchReports)
        .where(eq(deepSearchReports.id, reportId));
      expect(report).toMatchObject({
        status: "queued",
        citationCount: 0,
      });
      expect(report?.fullReport).toBeNull();
      expect(JSON.parse(report?.metadata ?? "{}")).toMatchObject({
        failureCode: "grounding_unavailable",
      });

      const rounds = await context.db
        .select()
        .from(deepSearchRounds)
        .where(eq(deepSearchRounds.reportId, reportId));
      expect(rounds).toEqual([]);
      expect(
        await context.db
          .select()
          .from(deepSearchCitations)
          .where(eq(deepSearchCitations.reportId, reportId)),
      ).toEqual([]);
      expect(context.queues.pdf.drain()).toEqual([]);
    },
  );

  it.each(["canonical", "legacy"] as const)(
    "fails safely and refunds after grounding retries are exhausted (%s)",
    async (kind) => {
      const at = new Date("2026-06-12T00:00:00.000Z");
      const patientId = randomUUID();
      const snapshotId = randomUUID();
      const reportId = randomUUID();

      await seedPatient(patientId, at);
      await seedLineageSnapshot(context.db, {
        snapshotId,
        patientId,
        contextHash: "ctx-deep-search-grounding-exhausted",
        at,
        summary: "NSCLC context for an ungrounded search.",
        documentIds: [],
      });
      await seedDeepSearchReport({ reportId, patientId, snapshotId, at });
      await context.db.insert(jobPaymentRecords).values({
        id: randomUUID(),
        userId: patientId,
        serviceType: "deep_search",
        jobId: reportId,
        paymentStatus: "reserved",
        reservationTransactionId: null,
        creditsCharged: 9,
        metadata: null,
        createdAt: at,
        updatedAt: at,
      });

      genAiMock.generateContent.mockResolvedValue({
        text: JSON.stringify({
          queryUsed: "model only search result",
          roundSummary: "The model asserts that a treatment works.",
          keyFindings: [
            { statement: "Unsupported model-authored medical claim." },
          ],
          recommendations: [],
          contradictions: [],
        }),
      });

      const message = createDeepSearchQueueMessage({
        reportId,
        patientId,
        userQuery: "What are evidence-backed next options?",
        totalRounds: 1,
        snapshotId,
        language: "en",
        traceId: `trace-${randomUUID()}`,
      });
      const ack = vi.fn();
      const retry = vi.fn();
      const batch = createMessageBatch(await deliveryBody(kind, message, 3), {
        attempts: 3,
        ack,
        retry,
      });
      const execution = createExecutionContext();

      await deepSearchWorker.queue(batch, context.env, execution);
      await execution.flush();

      expect(ack).toHaveBeenCalledOnce();
      expect(retry).not.toHaveBeenCalled();
      const [report] = await context.db
        .select()
        .from(deepSearchReports)
        .where(eq(deepSearchReports.id, reportId));
      expect(report).toMatchObject({
        status: "failed",
        fullReport: null,
        citationCount: 0,
      });
      const metadata = JSON.parse(report?.metadata ?? "{}");
      expect(metadata).toMatchObject({
        failureCode: "grounding_unavailable",
        error: "Research sources could not be verified.",
      });
      expect(metadata.error).not.toMatch(/gemini|google|model/iu);

      const [payment] = await context.db
        .select()
        .from(jobPaymentRecords)
        .where(eq(jobPaymentRecords.jobId, reportId));
      expect(payment?.paymentStatus).toBe("refunded");
      expect(context.queues.pdf.drain()).toEqual([]);
    },
  );

  it.each(["canonical", "legacy"] as const)(
    "completes with verified round evidence when generated report validation fails (%s)",
    async (kind) => {
      const at = new Date("2026-06-12T00:00:00.000Z");
      const patientId = randomUUID();
      const snapshotId = randomUUID();
      const reportId = randomUUID();
      const summary = "A grounded evidence summary.";
      const finding = "A grounded population-level finding.";

      await seedPatient(patientId, at);
      await seedLineageSnapshot(context.db, {
        snapshotId,
        patientId,
        contextHash: "ctx-deep-search-invalid-final",
        at,
        summary: "NSCLC context for a grounded search.",
        documentIds: [],
      });
      await seedDeepSearchReport({ reportId, patientId, snapshotId, at });

      genAiMock.generateContent
        .mockResolvedValueOnce({
          text: JSON.stringify({
            queryUsed: "grounded evidence",
            roundSummary: summary,
            keyFindings: [{ statement: finding }],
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
        })
        .mockResolvedValueOnce({
          text: "## Executive Summary\nAn uncited generated claim.",
        });

      const message = createDeepSearchQueueMessage({
        reportId,
        patientId,
        userQuery: "What are evidence-backed next options?",
        totalRounds: 1,
        snapshotId,
        language: "en",
        traceId: `trace-${randomUUID()}`,
      });
      const ack = vi.fn();
      const retry = vi.fn();
      const batch = createMessageBatch(await deliveryBody(kind, message, 1), {
        attempts: 1,
        ack,
        retry,
      });
      const execution = createExecutionContext();

      await deepSearchWorker.queue(batch, context.env, execution);
      await execution.flush();

      expect(ack).toHaveBeenCalledOnce();
      expect(retry).not.toHaveBeenCalled();
      const [report] = await context.db
        .select()
        .from(deepSearchReports)
        .where(eq(deepSearchReports.id, reportId));
      expect(report).toMatchObject({
        status: "completed",
        citationCount: 1,
      });
      expect(report?.fullReport).toContain(
        "## Executive Summary\n- A grounded evidence summary. [1]",
      );
      expect(report?.fullReport).toContain(
        "## Clinical Evidence\n- A grounded population-level finding. [1]",
      );
      expect(report?.fullReport).not.toContain("An uncited generated claim.");
      expect(JSON.parse(report?.metadata ?? "{}")).toMatchObject({
        assessmentStatus: "assessed",
      });
      expect(context.queues.pdf.drain()).toHaveLength(1);
    },
  );

  it("retains unknown lineage on completed legacy redelivery without rerunning Gemini", async () => {
    const at = new Date("2026-06-12T00:00:00.000Z");
    const patientId = randomUUID();
    const snapshotId = randomUUID();
    const reportId = randomUUID();
    const documentId = randomUUID();
    const olderInsightJobId = randomUUID();
    const latestInsightJobId = randomUUID();
    const traceId = `trace-${randomUUID()}`;
    const contextHash = "ctx-deep-search-redelivery";

    await seedPatient(patientId, at);
    await seedLineageSnapshot(context.db, {
      snapshotId,
      patientId,
      contextHash,
      at,
      summary: "Patient has EGFR-mutated NSCLC after osimertinib.",
      documentIds: [documentId],
    });
    await seedLineageDocumentWithInsights(context.db, {
      patientId,
      documentId,
      olderInsightJobId,
      latestInsightJobId,
      at,
    });
    await seedDeepSearchReport({
      reportId,
      patientId,
      snapshotId,
      at,
      status: "completed",
      metadata: { lastCompletedTraceId: traceId },
      fullReport: "## Executive Summary\nCompleted report.",
    });

    const message = createDeepSearchQueueMessage({
      reportId,
      patientId,
      userQuery: "What are evidence-backed next options?",
      totalRounds: 3,
      biomarkerContext: "EGFR exon 19 deletion",
      language: "en",
      traceId,
    });

    for (const attempts of [2, 3]) {
      const ack = vi.fn();
      const retry = vi.fn();
      const batch = createMessageBatch(message, { attempts, ack, retry });
      const execution = createExecutionContext();

      await deepSearchWorker.queue(batch, context.env, execution);
      await execution.flush();

      expect(ack).toHaveBeenCalledOnce();
      expect(retry).not.toHaveBeenCalled();
    }

    expect(genAiMock.generateContent).not.toHaveBeenCalled();

    const lineage = await context.db
      .select()
      .from(analysisLineage)
      .where(
        and(
          eq(analysisLineage.analysisType, "deep_search_report"),
          eq(analysisLineage.analysisRunId, reportId),
        ),
      );
    expect(lineage).toEqual([]);

    const [report] = await context.db
      .select()
      .from(deepSearchReports)
      .where(eq(deepSearchReports.id, reportId));
    expect(report?.status).toBe("completed");
    expect(report?.fullReport).toContain("Completed report.");
  });
});
