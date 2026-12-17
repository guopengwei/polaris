import { randomUUID } from "node:crypto";
import type { GenerateContentParameters, GoogleGenAI } from "@google/genai";
import { createSecondOpinionJobImpl } from "@workers/second-opinion/jobs";
import {
  loadSecondOpinion,
  type SecondOpinionRouteContext,
  upsertSecondOpinion,
} from "@workers/second-opinion/shared";
import * as alerts from "@workers/shared/alerts";
import { createWorkerContext } from "@workers/shared/context";
import * as gemini from "@workers/shared/gemini";
import * as runtime from "@workers/shared/llm-jobs/runtime";
import {
  assertLlmJobQueueMessage,
  createLlmJobQueueMessage,
  createSecondOpinionQueueMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { analysisArtifactId } from "~/lib/analysis-report/artifact-identity";
import {
  analysisLineage,
  documentInsights,
  documentProcessingJobs,
  documents,
  guidelineAnalysisRuns,
  guidelineJobs,
  llmJobs,
  patientContextSnapshots,
  secondOpinionReports,
  user,
} from "~/lib/database/schema";
import type { SecondOpinionPayload } from "~/lib/second-opinion/contract";

import {
  seedLineageDocumentWithInsights,
  seedLineageSnapshot,
} from "./utils/analysis-lineage-fixtures";
import { createTestContext } from "./utils/test-env";

function createExecutionContext() {
  const tasks: Promise<unknown>[] = [];
  return {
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
}

function createScheduledEvent(nowMs: number): ScheduledEvent {
  return {
    cron: "*/10 * * * *",
    scheduledTime: nowMs,
    noRetry() {
      // no-op in tests
    },
  } as ScheduledEvent;
}

function createSecondOpinionPayload(): SecondOpinionPayload {
  return {
    assessmentStatus: "assessed",
    executiveSummary: "Second-opinion lineage summary.",
    overallConfidence: "moderate",
    diagnosticCertainty: {
      assessment: "moderate",
      confidence: "moderate",
      explanation: "Diagnostic context is sufficient for lineage testing.",
      differentialDiagnoses: [],
      recommendedTests: [],
      diagnosticQuality: "Adequate",
    },
    treatmentReview: {
      currentApproachAssessment: "Current plan needs review.",
      alignmentWithStandards: "Partially aligned.",
      alternativeOptions: [],
      clinicalTrialMatching: [],
      emergingTherapies: [],
    },
    gapsIdentified: [],
    redFlags: [],
    questionsForOncologist: [],
    patientActions: [],
    candidAssessment: "Second-opinion lineage candid assessment.",
    keyTakeaways: ["Track source documents."],
  };
}

function createMessageBatch(
  body: unknown,
  options: { attempts: number; ack: () => void; retry: () => void },
): MessageBatch<unknown> {
  return {
    queue: "test-second-opinion",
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

describe("second-opinion worker runtime-v2 scheduled sweep", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let secondOpinionWorker: typeof import("@workers/second-opinion").default;

  beforeAll(async () => {
    secondOpinionWorker = (await import("@workers/second-opinion")).default;
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    (
      context.env as Env & {
        SECOND_OPINION_QUEUE?: Queue;
      }
    ).SECOND_OPINION_QUEUE = context.queues.ai;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(analysisLineage).run();
    await context.db.delete(documentInsights).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
    await context.db.delete(secondOpinionReports).run();
    await context.db.delete(guidelineJobs).run();
    await context.db.delete(guidelineAnalysisRuns).run();
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(llmJobs).run();
    context.queues.ai.drain();
    context.queues.pdf.drain();
    (
      context.env as Env & {
        ANALYSIS_REPORT_V2_SECOND_OPINION?: string;
        LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string;
      }
    ).ANALYSIS_REPORT_V2_SECOND_OPINION = "false";
    (
      context.env as Env & {
        LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string;
      }
    ).LLM_JOB_RUNTIME_V2_SECOND_OPINION = "false";
  });

  function createRouteContext(): SecondOpinionRouteContext {
    const execution = createExecutionContext();
    const workerContext = createWorkerContext(
      "second-opinion-worker",
      new Request("https://second-opinion.internal/test"),
      context.env,
      execution,
    );
    return {
      ...workerContext,
      params: {},
    };
  }

  async function seedPatient(patientId: string) {
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Second Opinion Runtime V2 Patient",
      preferredLanguage: null,
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  async function seedSnapshot(input: {
    snapshotId: string;
    patientId: string;
    contextHash: string;
    at: Date;
    documentIds?: string[];
    sourceInsights?: Parameters<
      typeof seedLineageSnapshot
    >[1]["sourceInsights"];
  }) {
    await seedLineageSnapshot(context.db, {
      ...input,
      summary: "Patient summary for second-opinion scheduling.",
    });
  }

  it("keys cached opinions by record evidence, model, snapshot and questions", async () => {
    const patientId = randomUUID();
    const snapshotId = randomUUID();
    const at = new Date();
    await seedPatient(patientId);
    await seedSnapshot({
      patientId,
      snapshotId,
      contextHash: "cache-contract",
      at,
    });
    const route = createRouteContext();
    const stored = await upsertSecondOpinion(
      route,
      {
        patientId,
        guidelineId: "current-care-plan",
        contextHash: "cache-contract",
        questionHash: "questions",
        questions: [],
        payload: createSecondOpinionPayload(),
        latencyMs: 1,
        language: "en",
      },
      route.logger,
    );
    const load = () =>
      loadSecondOpinion(
        route,
        patientId,
        "current-care-plan",
        "cache-contract",
        "questions",
        "en",
        undefined,
        { requireCurrentEvidence: true },
      );
    expect((await load())?.id).toBe(stored.id);
    await context.db
      .update(secondOpinionReports)
      .set({
        metadata: JSON.stringify({
          ...JSON.parse(stored.metadata ?? "{}"),
          recordEvidence: false,
        }),
      })
      .where(eq(secondOpinionReports.id, stored.id));
    expect(await load()).toBeNull();
    await context.db
      .update(secondOpinionReports)
      .set({ metadata: stored.metadata })
      .where(eq(secondOpinionReports.id, stored.id));
    await context.db
      .update(secondOpinionReports)
      .set({ model: "obsolete-model" })
      .where(eq(secondOpinionReports.id, stored.id));
    expect(await load()).toBeNull();
    await context.db
      .update(secondOpinionReports)
      .set({ model: stored.model, metadata: null })
      .where(eq(secondOpinionReports.id, stored.id));
    expect(await load()).toBeNull();
  });

  it.each([
    ["queue", true],
    ["queue", false],
    ["http", true],
  ] as const)(
    "assesses the pinned records through %s with Gemini citations available %s",
    async (entryPoint, cited) => {
      const patientId = randomUUID();
      const snapshotId = randomUUID();
      const contextHash = randomUUID();
      const at = new Date();
      await seedPatient(patientId);
      await seedSnapshot({ snapshotId, patientId, contextHash, at });
      await context.db
        .update(patientContextSnapshots)
        .set({
          summary:
            entryPoint === "http"
              ? [
                  "# Patient Context Snapshot",
                  "## Patient Demographics",
                  "- Stage: stage II",
                  "## Clinical Entities (from documents)",
                  "- Treatments: Tamoxifen",
                  "## Document Summaries",
                  "Record-only private marker",
                  "## Clinical Entities (from documents)",
                  "- Treatments: narrative-only marker",
                ].join("\n")
              : "Record-only private marker. The diagnosis and proposed plan are documented here.",
          metadata: JSON.stringify({
            sourceInsights: [],
            condition: {
              label: "Breast cancer",
              source: "profile",
              selectionRule: "explicit_profile",
            },
            researchContext:
              entryPoint === "http"
                ? undefined
                : { stage: "stage II", protocol: ["Tamoxifen"] },
          }),
        })
        .where(eq(patientContextSnapshots.id, snapshotId));
      const env = context.env;
      const previousGrounding = env.GROUNDED_EVIDENCE_V1_SECOND_OPINION;
      const previousKey = env.GEMINI_API_KEY;
      env.ANALYSIS_REPORT_V2_SECOND_OPINION = "true";
      env.LLM_JOB_RUNTIME_V2_SECOND_OPINION = "true";
      env.GROUNDED_EVIDENCE_V1_SECOND_OPINION = "true";
      env.GEMINI_API_KEY = "fixture-key";
      const study = "The study reported an endpoint.";
      const url = "https://example.org/study";
      const search = vi.fn(async (_url: string, _init: RequestInit) =>
        Response.json({
          status: "completed",
          steps: [
            {
              type: "google_search_call",
              arguments: { queries: ["breast cancer recent studies"] },
            },
            {
              type: "model_output",
              content: [
                {
                  type: "text",
                  text: study,
                  annotations: cited
                    ? [
                        {
                          type: "url_citation",
                          url,
                          title: "Study",
                          start_index: 0,
                          end_index: study.length,
                        },
                      ]
                    : [],
                },
              ],
            },
          ],
        }),
      );
      vi.stubGlobal("fetch", search);
      const prompts: string[] = [];
      const generateContent = vi.fn(
        async (request: GenerateContentParameters) => {
          const prompt =
            (request.contents as Array<{ parts: Array<{ text: string }> }>)[0]
              ?.parts[0]?.text ?? "";
          if (prompt.includes("Select cited spans"))
            return {
              candidates: [
                {
                  content: {
                    parts: [
                      {
                        text: JSON.stringify({
                          claims: [
                            {
                              topic: "care_team_question",
                              spanRefs: ["span:1"],
                            },
                          ],
                        }),
                      },
                    ],
                  },
                },
              ],
            };
          prompts.push(prompt);
          return { text: JSON.stringify(createSecondOpinionPayload()) };
        },
      );
      const client = vi.spyOn(gemini, "createGeminiClient").mockReturnValue({
        models: { generateContent },
      } as unknown as GoogleGenAI);
      try {
        if (entryPoint === "http") {
          const execution = createExecutionContext();
          const httpEnv = { ...env, API_AUTH_TOKEN: "fixture-auth" };
          for (const cached of [false, true]) {
            const response = await secondOpinionWorker.fetch(
              new Request(
                "https://second-opinion.internal/v1/guidelines/second-opinion",
                {
                  method: "POST",
                  headers: {
                    "x-api-key": "fixture-auth",
                    "content-type": "application/json",
                  },
                  body: JSON.stringify({
                    patientId,
                    guidelineId: "old-client-label",
                    contextHash,
                    language: "en",
                  }),
                },
              ),
              httpEnv,
              execution,
            );
            expect(response.status).toBe(200);
            expect(await response.json()).toMatchObject({ cached });
          }
          await execution.flush();
        } else {
          const result = await createSecondOpinionJobImpl(
            createRouteContext(),
            {
              patientId,
              guidelineId: "Breast cancer",
              contextHash,
              questions: [],
              questionHash: "default-no-questions",
              language: "en",
            },
          );
          const job = await context.db.query.llmJobs.findFirst({
            where: eq(llmJobs.id, result.id ?? ""),
          });
          const payload = JSON.parse(job?.payload ?? "{}");
          expect(payload).toMatchObject({ snapshotId, contextHash });
          expect(payload).not.toHaveProperty("analysisRunId");
          const message = context.queues.ai.drain()[0];
          const retry = vi.fn();
          const execution = createExecutionContext();
          for (let i = 0; i < 2; i++)
            await secondOpinionWorker.queue(
              createMessageBatch(message, { ack: vi.fn(), retry, attempts: 1 }),
              env,
              execution,
            );
          await execution.flush();
          expect(retry).not.toHaveBeenCalled();
        }
        expect(search).toHaveBeenCalledOnce();
        const research = JSON.parse(String(search.mock.calls[0]?.[1].body));
        expect(research).toMatchObject({
          tools: [{ type: "google_search" }],
          store: false,
        });
        for (const detail of ["Breast cancer", "stage II", "Tamoxifen"])
          expect(research.input).toContain(detail);
        expect(research.input).not.toContain("Record-only private marker");
        expect(research.input).not.toContain("narrative-only marker");
        expect(prompts).toHaveLength(1);
        expect(prompts[0]).toContain("Record-only private marker");
        const report = await context.db.query.secondOpinionReports.findFirst({
          where: eq(secondOpinionReports.patientId, patientId),
        });
        expect(report?.analysisRunId).toBeNull();
        expect(JSON.parse(report?.metadata ?? "{}").groundingStatus).toBe(
          cited ? "verified" : "partial",
        );
        const manifest = JSON.parse(report?.reportManifest ?? "{}");
        if (cited) {
          expect(prompts[0]).toContain(study);
          expect(manifest.sources).toContainEqual(
            expect.objectContaining({ url, type: "external" }),
          );
        } else {
          expect(prompts[0]).not.toContain(study);
          expect(manifest.assessmentStatus).toBe("partial");
          expect(manifest.keyFindings).toEqual([]);
          expect(
            manifest.sources.map((source: { type: string }) => source.type),
          ).toEqual(["patient"]);
        }
      } finally {
        env.GROUNDED_EVIDENCE_V1_SECOND_OPINION = previousGrounding;
        env.GEMINI_API_KEY = previousKey;
        client.mockRestore();
        vi.unstubAllGlobals();
      }
    },
  );

  it("records document insight lineage when storing second opinion", async () => {
    const patientId = randomUUID();
    const snapshotId = randomUUID();
    const documentId = randomUUID();
    const olderInsightJobId = randomUUID();
    const latestInsightJobId = randomUUID();
    const contextHash = "ctx-second-opinion-lineage";
    const questionHash = "question-hash-lineage";
    const now = new Date();

    await seedPatient(patientId);
    await seedLineageDocumentWithInsights(context.db, {
      patientId,
      documentId,
      olderInsightJobId,
      latestInsightJobId,
      at: now,
    });
    await seedSnapshot({
      snapshotId,
      patientId,
      contextHash,
      at: now,
      documentIds: [documentId],
      sourceInsights: [
        {
          documentId,
          documentInsightId: olderInsightJobId,
          sourceJobId: olderInsightJobId,
        },
      ],
    });

    const routeContext = createRouteContext();
    const stored = await upsertSecondOpinion(
      routeContext,
      {
        patientId,
        guidelineId: "current-care-plan",
        contextHash,
        questionHash,
        questions: [],
        payload: createSecondOpinionPayload(),
        latencyMs: 123,
        language: "en",
      },
      routeContext.logger,
    );

    const lineage = await context.db.select().from(analysisLineage);
    expect(lineage).toEqual([
      expect.objectContaining({
        patientId,
        analysisType: "second_opinion",
        analysisRunId: stored.id,
        contextHash,
        documentId,
        documentInsightId: olderInsightJobId,
        sourceJobId: olderInsightJobId,
      }),
    ]);
  });

  it("refuses to persist a partial payload as completed", async () => {
    const routeContext = createRouteContext();
    await expect(
      upsertSecondOpinion(
        routeContext,
        {
          patientId: randomUUID(),
          guidelineId: "current-care-plan",
          contextHash: "ctx-invalid",
          questionHash: "questions-invalid",
          questions: [],
          payload: { executiveSummary: "Partial" } as never,
          latencyMs: 10,
          language: "en",
        },
        routeContext.logger,
      ),
    ).rejects.toThrow("Refusing to persist an invalid second-opinion report");

    expect(await context.db.select().from(secondOpinionReports)).toEqual([]);
  });

  async function seedLegacyAndCanonicalJob(input: {
    jobId: string;
    patientId: string;
    staleAt: Date;
  }) {
    await context.db.insert(guidelineJobs).values({
      id: input.jobId,
      type: "second-opinion",
      patientId: input.patientId,
      guidelineId: "current-care-plan",
      contextHash: "ctx-second-opinion-runtime-v2",
      questionHash: "question-hash-runtime-v2",
      language: "en",
      status: "queued",
      attempts: 0,
      maxAttempts: 5,
      payload: JSON.stringify({
        questions: [],
        force: false,
        language: "en",
      }),
      result: null,
      resultId: null,
      lastError: null,
      queuedAt: input.staleAt,
      startedAt: null,
      completedAt: null,
      nextAttemptAt: null,
      createdAt: input.staleAt,
      updatedAt: input.staleAt,
    });

    await context.db.insert(secondOpinionReports).values({
      id: randomUUID(),
      analysisRunId: null,
      patientId: input.patientId,
      guidelineId: "current-care-plan",
      contextHash: "ctx-second-opinion-runtime-v2",
      questionHash: "question-hash-runtime-v2",
      language: "en",
      questions: JSON.stringify([]),
      report: JSON.stringify(null),
      status: "pending",
      currentStage: "loading_analysis",
      model: "gemini-4-hydrogen",
      latencyMs: 0,
      metadata: null,
      generatedAt: input.staleAt,
      createdAt: input.staleAt,
      updatedAt: input.staleAt,
    });

    await context.db.insert(llmJobs).values({
      id: input.jobId,
      worker: "second-opinion",
      jobType: "second-opinion",
      patientId: input.patientId,
      requestedBy: input.patientId,
      status: "queued",
      phase: "default",
      priority: "interactive",
      attempt: 0,
      maxAttempts: 5,
      sweepAttempts: 0,
      traceId: null,
      idempotencyKey: `runtime-v2-second-opinion-${input.jobId}`,
      payload: JSON.stringify({
        guidelineId: "current-care-plan",
        contextHash: "ctx-second-opinion-runtime-v2",
        questionHash: "question-hash-runtime-v2",
        questions: [],
        force: false,
        language: "en",
      }),
      resultRef: null,
      lastError: null,
      availableAt: input.staleAt,
      queuedAt: input.staleAt,
      claimedAt: null,
      leaseExpiresAt: null,
      completedAt: null,
      legacyTable: "guideline_jobs",
      legacyJobId: input.jobId,
      createdAt: input.staleAt,
      updatedAt: input.staleAt,
    });
  }

  it.each([true, false])(
    "publishes permanent failure effects only after fenced settlement (interrupt=%s)",
    async (interrupt) => {
      const patientId = randomUUID();
      const jobId = randomUUID();
      await seedPatient(patientId);
      await seedLegacyAndCanonicalJob({
        jobId,
        patientId,
        staleAt: new Date(Date.now() - 20 * 60_000),
      });
      context.env.LLM_JOB_RUNTIME_V2_SECOND_OPINION = "true";
      const reportId = analysisArtifactId("second_opinion", jobId);
      await context.db
        .update(secondOpinionReports)
        .set({ id: reportId })
        .where(eq(secondOpinionReports.patientId, patientId));
      const notify = vi.fn(async () => {
        expect(
          (
            await context.db.query.llmJobs.findFirst({
              where: eq(llmJobs.id, jobId),
            })
          )?.status,
        ).toBe("failed");
      });
      const dispatcher = vi
        .spyOn(alerts, "createAlertDispatcher")
        .mockReturnValue({ notify });
      if (interrupt)
        context.sqlite.exec(
          `CREATE TRIGGER fail_settlement BEFORE UPDATE OF terminal_outcome ON llm_jobs BEGIN SELECT RAISE(ABORT,'interrupted'); END;`,
        );
      const ack = vi.fn();
      try {
        const execution = createExecutionContext();
        const consume = secondOpinionWorker.queue(
          createMessageBatch(
            createLlmJobQueueMessage({
              jobId,
              worker: "second-opinion",
              jobType: "second-opinion",
              phase: "default",
              attempt: 0,
            }),
            { attempts: 1, ack, retry: vi.fn() },
          ),
          context.env,
          execution,
        );
        if (interrupt) await expect(consume).rejects.toThrow();
        else await consume;
        const job = await context.db.query.llmJobs.findFirst({
          where: eq(llmJobs.id, jobId),
        });
        expect(job?.status).toBe(interrupt ? "processing" : "failed");
        const report = await context.db.query.secondOpinionReports.findFirst({
          where: eq(secondOpinionReports.id, reportId),
        });
        expect(report?.status).toBe(interrupt ? "pending" : "failed");
        const letter = await context.db.query.integrationDeadLetters.findFirst({
          where: (row, { eq }) => eq(row.id, `second-opinion:${jobId}`),
        });
        expect(Boolean(letter)).toBe(!interrupt);
        expect(notify).toHaveBeenCalledTimes(interrupt ? 0 : 1);
        expect(ack).toHaveBeenCalledTimes(interrupt ? 0 : 1);
      } finally {
        context.sqlite.exec("DROP TRIGGER IF EXISTS fail_settlement");
        dispatcher.mockRestore();
      }
    },
  );

  it("aborts the provider at the actual canonical lease expiry while job age still permits retry", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const now = new Date(Math.ceil(Date.now() / 1000) * 1000);
    await seedPatient(patientId);
    await seedSnapshot({
      patientId,
      snapshotId: randomUUID(),
      contextHash: "ctx-second-opinion-runtime-v2",
      at: now,
    });
    await seedLegacyAndCanonicalJob({ patientId, jobId, staleAt: now });
    context.env.LLM_JOB_RUNTIME_V2_SECOND_OPINION = "true";
    const realClaim = runtime.claimLlmJob;
    const claim = vi
      .spyOn(runtime, "claimLlmJob")
      .mockImplementation((db, input, options) =>
        realClaim(db, { ...input, leaseMs: 2000 }, options),
      );
    let started!: (request: GenerateContentParameters) => void;
    const requested = new Promise<GenerateContentParameters>((resolve) => {
      started = resolve;
    });
    const generateContent = vi.fn((request: GenerateContentParameters) => {
      started(request);
      return new Promise((_, reject) =>
        request.config?.abortSignal?.addEventListener(
          "abort",
          () => reject(request.config?.abortSignal?.reason),
          { once: true },
        ),
      );
    });
    const client = vi.spyOn(gemini, "createGeminiClient").mockReturnValue({
      models: { generateContent },
    } as unknown as GoogleGenAI);
    try {
      vi.useFakeTimers({ now });
      const ack = vi.fn();
      const retry = vi.fn();
      const execution = createExecutionContext();
      const work = secondOpinionWorker.queue(
        createMessageBatch(
          createLlmJobQueueMessage({
            jobId,
            worker: "second-opinion",
            jobType: "second-opinion",
            phase: "default",
            attempt: 0,
          }),
          { attempts: 1, ack, retry },
        ),
        context.env,
        execution,
      );
      const request = await requested;
      const claimed = await context.db.query.llmJobs.findFirst({
        where: eq(llmJobs.id, jobId),
      });
      expect(claimed?.leaseExpiresAt?.getTime()).toBe(now.getTime() + 2000);
      expect(request.config?.httpOptions?.timeout).toBe(2000);
      await vi.advanceTimersByTimeAsync(2000);
      await work;
      await execution.flush();
      expect(request.config?.abortSignal?.aborted).toBe(true);
      expect(ack).not.toHaveBeenCalled();
      expect(retry).toHaveBeenCalledOnce();
      expect(
        await context.db.query.llmJobs.findFirst({
          where: eq(llmJobs.id, jobId),
        }),
      ).toMatchObject({ status: "queued", resultRef: null, attempt: 1 });
    } finally {
      claim.mockRestore();
      client.mockRestore();
      vi.useRealTimers();
    }
  });

  it("retries early canonical deliveries instead of reporting an invalid payload", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const now = new Date();
    await seedPatient(patientId);
    await seedLegacyAndCanonicalJob({ jobId, patientId, staleAt: now });
    context.env.LLM_JOB_RUNTIME_V2_SECOND_OPINION = "true";
    await context.db
      .update(llmJobs)
      .set({
        availableAt: new Date(now.getTime() + 60_000),
      })
      .where(eq(llmJobs.id, jobId));
    const ack = vi.fn();
    const retry = vi.fn();
    const execution = createExecutionContext();
    await secondOpinionWorker.queue(
      createMessageBatch(
        createLlmJobQueueMessage({
          jobId,
          worker: "second-opinion",
          jobType: "second-opinion",
          phase: "default",
          attempt: 0,
        }),
        { attempts: 1, ack, retry },
      ),
      context.env,
      execution,
    );
    await execution.flush();
    expect(ack).not.toHaveBeenCalled();
    expect(retry).toHaveBeenCalledWith({ delaySeconds: expect.any(Number) });
    const job = await context.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, jobId),
    });
    expect(job).toMatchObject({ status: "queued", attempt: 0 });
  });

  it.each(["claim_failure", "invalid_stored_payload"])(
    "handles %s without falling through to legacy parsing",
    async (scenario) => {
      const patientId = randomUUID();
      const jobId = randomUUID();
      await seedPatient(patientId);
      await seedLegacyAndCanonicalJob({
        jobId,
        patientId,
        staleAt: new Date(),
      });
      context.env.LLM_JOB_RUNTIME_V2_SECOND_OPINION = "true";
      if (scenario === "invalid_stored_payload") {
        await context.db
          .update(llmJobs)
          .set({ payload: "{}" })
          .where(eq(llmJobs.id, jobId));
      }
      if (scenario === "claim_failure") {
        context.sqlite.exec(`CREATE TRIGGER fail_canonical_claim BEFORE UPDATE OF status ON llm_jobs
          WHEN NEW.status='processing' BEGIN SELECT RAISE(ABORT, 'D1 unavailable'); END;`);
      }
      try {
        const ack = vi.fn();
        const retry = vi.fn();
        const execution = createExecutionContext();
        await secondOpinionWorker.queue(
          createMessageBatch(
            createLlmJobQueueMessage({
              jobId,
              worker: "second-opinion",
              jobType: "second-opinion",
              phase: "default",
              attempt: 0,
            }),
            { attempts: 1, ack, retry },
          ),
          context.env,
          execution,
        );
        await execution.flush();
        const job = await context.db.query.llmJobs.findFirst({
          where: eq(llmJobs.id, jobId),
        });
        if (scenario === "claim_failure") {
          expect(job).toMatchObject({ status: "queued", attempt: 0 });
          expect(ack).not.toHaveBeenCalled();
          expect(retry).toHaveBeenCalledWith({ delaySeconds: 15 });
        } else {
          expect(job?.status).toBe("failed");
          const legacy = await context.db.query.guidelineJobs.findFirst({
            where: eq(guidelineJobs.id, jobId),
          });
          expect(legacy?.status).toBe("failed");
          expect(ack).toHaveBeenCalledOnce();
          expect(retry).not.toHaveBeenCalled();
        }
      } finally {
        context.sqlite.exec("DROP TRIGGER IF EXISTS fail_canonical_claim");
      }
    },
  );

  it("consumes persisted Case Refresh jobs with the original default question hash", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    await seedPatient(patientId);
    await seedLegacyAndCanonicalJob({ jobId, patientId, staleAt: new Date() });
    context.env.LLM_JOB_RUNTIME_V2_SECOND_OPINION = "true";
    await context.db
      .update(guidelineJobs)
      .set({ questionHash: "default" })
      .where(eq(guidelineJobs.id, jobId));
    await context.db
      .update(llmJobs)
      .set({
        payload: JSON.stringify({
          guidelineId: "current-care-plan",
          contextHash: "ctx-second-opinion-runtime-v2",
          questionHash: "default",
          language: "en",
        }),
      })
      .where(eq(llmJobs.id, jobId));
    await context.db
      .update(secondOpinionReports)
      .set({
        id: analysisArtifactId("second_opinion", jobId),
        questionHash: "default",
        status: "completed",
        report: JSON.stringify(createSecondOpinionPayload()),
      })
      .where(eq(secondOpinionReports.patientId, patientId));
    const ack = vi.fn();
    const retry = vi.fn();
    const execution = createExecutionContext();
    await secondOpinionWorker.queue(
      createMessageBatch(
        createLlmJobQueueMessage({
          jobId,
          worker: "second-opinion",
          jobType: "second-opinion",
          phase: "initializing",
          attempt: 0,
        }),
        { attempts: 1, ack, retry },
      ),
      context.env,
      execution,
    );
    await execution.flush();
    const job = await context.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, jobId),
    });
    expect(job?.status).toBe("completed");
    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
  });

  it("uses a caller-provided job id when scheduling a legacy job", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-second-opinion-supplied-job";
    const now = new Date();

    await seedPatient(patientId);
    await seedSnapshot({ snapshotId, patientId, contextHash, at: now });

    const execution = createExecutionContext();
    const response = await secondOpinionWorker.fetch(
      new Request(
        "https://second-opinion.internal/v1/guidelines/jobs/second-opinion",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": "test-token",
          },
          body: JSON.stringify({
            jobId,
            patientId,
            guidelineId: "current-care-plan",
            contextHash,
            language: "en",
          }),
        },
      ),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();

    expect(response.status).toBe(200);
    const body = (await response.json()) as { jobId: string };
    expect(body.jobId).toBe(jobId);

    const [job] = await context.db
      .select({ id: guidelineJobs.id })
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, jobId))
      .limit(1);
    expect(job?.id).toBe(jobId);

    const queuedMessages = context.queues.ai.drain();
    expect(queuedMessages).toHaveLength(1);
    expect((queuedMessages[0] as { jobId: string }).jobId).toBe(jobId);
  });

  it("persists admin recovery provenance on a forced replacement job", async () => {
    const patientId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-second-opinion-admin-recovery";
    const jobId = "remediation:second-opinion:dead-letter-1";
    const now = new Date();

    await seedPatient(patientId);
    await seedSnapshot({ snapshotId, patientId, contextHash, at: now });

    const execution = createExecutionContext();
    const response = await secondOpinionWorker.fetch(
      new Request(
        "https://second-opinion.internal/v1/guidelines/jobs/second-opinion",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": "test-token",
          },
          body: JSON.stringify({
            jobId,
            patientId,
            guidelineId: "current-care-plan",
            contextHash,
            force: true,
            language: "en",
            recoveryDeadLetterId: "dead-letter-1",
            recoveryOriginalJobId: "failed-job-1",
          }),
        },
      ),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();

    expect(response.status).toBe(200);
    const job = await context.db.query.guidelineJobs.findFirst({
      where: eq(guidelineJobs.id, jobId),
    });
    expect(JSON.parse(job?.payload ?? "{}")).toMatchObject({
      force: true,
      recovery: {
        deadLetterId: "dead-letter-1",
        originalJobId: "failed-job-1",
      },
    });
    expect(job?.generationKey).toContain("dead-letter-1");
  });

  it("retries scheduling with the same supplied job id", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-second-opinion-supplied-job-retry";
    const now = new Date();

    await seedPatient(patientId);
    await seedSnapshot({ snapshotId, patientId, contextHash, at: now });

    const requestBody = {
      jobId,
      patientId,
      guidelineId: "current-care-plan",
      contextHash,
      language: "en",
    };

    const firstExecution = createExecutionContext();
    const firstResponse = await secondOpinionWorker.fetch(
      new Request(
        "https://second-opinion.internal/v1/guidelines/jobs/second-opinion",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": "test-token",
          },
          body: JSON.stringify(requestBody),
        },
      ),
      context.env as unknown as Env,
      firstExecution,
    );
    await firstExecution.flush();

    expect(firstResponse.status).toBe(200);
    const first = (await firstResponse.json()) as {
      jobId: string;
      queued: boolean;
    };
    expect(first.jobId).toBe(jobId);
    expect(first.queued).toBe(true);
    context.queues.ai.drain();

    const secondExecution = createExecutionContext();
    const secondResponse = await secondOpinionWorker.fetch(
      new Request(
        "https://second-opinion.internal/v1/guidelines/jobs/second-opinion",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": "test-token",
          },
          body: JSON.stringify(requestBody),
        },
      ),
      context.env as unknown as Env,
      secondExecution,
    );
    await secondExecution.flush();

    expect(secondResponse.status).toBe(200);
    const second = (await secondResponse.json()) as {
      jobId: string;
      queued: boolean;
    };
    expect(second.jobId).toBe(jobId);
    expect(second.queued).toBe(true);

    const retriedMessages = context.queues.ai.drain();
    expect(
      retriedMessages.some(
        (message) => (message as { jobId?: string }).jobId === jobId,
      ),
    ).toBe(true);
  });

  it("creates a missing canonical row before runtime-v2 retry dispatch", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "ctx-second-opinion-missing-canonical";
    const now = new Date();

    await seedPatient(patientId);
    await seedSnapshot({ snapshotId, patientId, contextHash, at: now });

    const requestBody = {
      jobId,
      patientId,
      guidelineId: "current-care-plan",
      contextHash,
      language: "en",
    };

    const firstExecution = createExecutionContext();
    const firstResponse = await secondOpinionWorker.fetch(
      new Request(
        "https://second-opinion.internal/v1/guidelines/jobs/second-opinion",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": "test-token",
          },
          body: JSON.stringify(requestBody),
        },
      ),
      context.env as unknown as Env,
      firstExecution,
    );
    await firstExecution.flush();
    expect(firstResponse.status).toBe(200);
    context.queues.ai.drain();

    const missingCanonical = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(missingCanonical).toBeUndefined();

    (
      context.env as Env & {
        LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string;
      }
    ).LLM_JOB_RUNTIME_V2_SECOND_OPINION = "true";

    const retryExecution = createExecutionContext();
    const retryResponse = await secondOpinionWorker.fetch(
      new Request(
        "https://second-opinion.internal/v1/guidelines/jobs/second-opinion",
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": "test-token",
          },
          body: JSON.stringify(requestBody),
        },
      ),
      context.env as unknown as Env,
      retryExecution,
    );
    await retryExecution.flush();

    expect(retryResponse.status).toBe(200);
    const retry = (await retryResponse.json()) as {
      jobId: string;
      queued: boolean;
    };
    expect(retry.jobId).toBe(jobId);
    expect(retry.queued).toBe(true);

    const retriedMessages = context.queues.ai.drain();
    expect(retriedMessages).toHaveLength(1);
    const canonicalMessage = assertLlmJobQueueMessage(retriedMessages[0]);
    expect(canonicalMessage.jobId).toBe(jobId);
    expect(canonicalMessage.worker).toBe("second-opinion");
    expect(canonicalMessage.jobType).toBe("second-opinion");

    const canonicalJob = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(canonicalJob?.worker).toBe("second-opinion");
    expect(canonicalJob?.jobType).toBe("second-opinion");
    expect(canonicalJob?.status).toBe("queued");
    expect(canonicalJob?.attempt).toBe(0);
    expect(canonicalJob?.claimedAt).toBeNull();
    expect(canonicalJob?.leaseExpiresAt).toBeNull();
    expect(canonicalJob?.legacyTable).toBe("guideline_jobs");
    expect(canonicalJob?.legacyJobId).toBe(jobId);
  });

  it("uses canonical llm sweep when runtime-v2 flag is on", async () => {
    const nowMs = Date.now();
    const staleAt = new Date(nowMs - 8 * 60_000);
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await seedLegacyAndCanonicalJob({ jobId, patientId, staleAt });
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string }
    ).LLM_JOB_RUNTIME_V2_SECOND_OPINION = "true";

    const execution = createExecutionContext();
    await secondOpinionWorker.scheduled(
      createScheduledEvent(nowMs),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();

    const drained = context.queues.ai.drain();
    expect(drained).toHaveLength(1);
    const queueMessage = assertLlmJobQueueMessage(drained[0]);
    expect(queueMessage.jobId).toBe(jobId);
    expect(queueMessage.worker).toBe("second-opinion");
    expect(queueMessage.jobType).toBe("second-opinion");

    const [legacyJob] = await context.db
      .select({ status: guidelineJobs.status })
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, jobId))
      .limit(1);
    expect(legacyJob?.status).toBe("queued");
  });

  it("keeps legacy stale sweep path when runtime-v2 flag is off", async () => {
    const nowMs = Date.now();
    const staleAt = new Date(nowMs - 12 * 60_000);
    const patientId = randomUUID();
    const jobId = randomUUID();

    await seedPatient(patientId);
    await seedLegacyAndCanonicalJob({ jobId, patientId, staleAt });
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_SECOND_OPINION?: string }
    ).LLM_JOB_RUNTIME_V2_SECOND_OPINION = "false";

    const execution = createExecutionContext();
    await secondOpinionWorker.scheduled(
      createScheduledEvent(nowMs),
      context.env as unknown as Env,
      execution,
    );
    await execution.flush();

    expect(context.queues.ai.drain()).toHaveLength(0);

    const [legacyJob] = await context.db
      .select({ status: guidelineJobs.status })
      .from(guidelineJobs)
      .where(eq(guidelineJobs.id, jobId))
      .limit(1);
    expect(legacyJob?.status).toBe("failed");
  });

  it.each([true, false])(
    "recovers only the owning execution at the same timestamp: %s",
    async (ownsArtifact) => {
      const patientId = randomUUID();
      const jobId = randomUUID();
      const reportId = ownsArtifact
        ? analysisArtifactId("second_opinion", jobId)
        : randomUUID();
      const guidelineId = "current-care-plan";
      const contextHash = "ctx-second-opinion-recovered";
      const questionHash = "question-hash-recovered";
      const queuedAt = new Date(Date.now() - 60_000);
      const completedAt = queuedAt;

      await seedPatient(patientId);
      await context.db.insert(secondOpinionReports).values({
        id: reportId,
        analysisRunId: null,
        patientId,
        guidelineId,
        contextHash,
        questionHash,
        language: "en",
        questions: JSON.stringify([]),
        report: JSON.stringify(createSecondOpinionPayload()),
        status: "completed",
        currentStage: "completed",
        model: "gemini-4-hydrogen",
        latencyMs: 1000,
        metadata: null,
        generatedAt: completedAt,
        createdAt: completedAt,
        updatedAt: completedAt,
      });

      await context.db.insert(guidelineJobs).values({
        id: jobId,
        type: "second-opinion",
        patientId,
        guidelineId,
        contextHash,
        questionHash,
        language: "en",
        status: "processing",
        attempts: 1,
        maxAttempts: 5,
        payload: JSON.stringify({ force: true, questions: [], language: "en" }),
        result: null,
        resultId: null,
        lastError: null,
        queuedAt,
        startedAt: queuedAt,
        completedAt: null,
        nextAttemptAt: null,
        createdAt: queuedAt,
        updatedAt: queuedAt,
      });

      const ack = vi.fn();
      const retry = vi.fn();
      const message = createSecondOpinionQueueMessage({
        jobId,
        patientId,
        guidelineId,
        contextHash,
        questionHash,
        questions: [],
        force: true,
        language: "en",
      });

      const execution = createExecutionContext();
      await secondOpinionWorker.queue(
        createMessageBatch(message, { attempts: 1, ack, retry }),
        context.env as unknown as Env,
        execution,
      );
      await execution.flush();

      const [job] = await context.db
        .select({
          status: guidelineJobs.status,
          resultId: guidelineJobs.resultId,
          result: guidelineJobs.result,
        })
        .from(guidelineJobs)
        .where(eq(guidelineJobs.id, jobId))
        .limit(1);

      if (!ownsArtifact) {
        expect(job?.status).toBe("processing");
        expect(job?.resultId).toBeNull();
        expect(context.queues.pdf.drain()).toHaveLength(0);
        return;
      }
      expect(job?.status).toBe("completed");
      expect(job?.resultId).toBe(reportId);
      expect(JSON.parse(job?.result ?? "{}")).toMatchObject({
        id: reportId,
        status: "completed",
      });
      expect(context.queues.pdf.drain()).toHaveLength(1);
      expect(ack).toHaveBeenCalledOnce();
      expect(retry).not.toHaveBeenCalled();
    },
  );
});
