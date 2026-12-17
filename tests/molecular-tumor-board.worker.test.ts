import { randomUUID } from "node:crypto";
import molecularTumorBoardWorker from "@workers/molecular-tumor-board";
import { assertLlmJobQueueMessage } from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import type { MolecularTumorBoardQueueMessage } from "~/../workers/molecular-tumor-board/types";
import { parseMtbResult } from "~/lib/analysis-report/mtb-result";
import {
  aiTaskOutputs,
  aiTasks,
  analysisLineage,
  documentInsights,
  documentProcessingJobs,
  documents,
  jobPaymentRecords,
  llmJobs,
  molecularTumorBoardReports,
  user,
} from "~/lib/database/schema";
import { mtbExtraction, mtbResultFixture } from "./fixtures/mtb-result";
import { createTestContext } from "./utils/test-env";

type WorkerModule =
  typeof import("~/lib/services/molecular-tumor-board.server");

function createExecutionContext() {
  const tasks: Promise<unknown>[] = [];
  const execution: ExecutionContext & { flush(): Promise<void> } = {
    waitUntil(promise: Promise<unknown>) {
      tasks.push(promise);
    },
    passThroughOnException() {
      // noop in tests
    },
    async flush() {
      await Promise.all(tasks);
    },
  } as ExecutionContext & { flush(): Promise<void> };
  return execution;
}

function createDeferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createMessageBatch(
  body: unknown,
  options: { attempts: number; ack: () => void; retry: () => void },
): MessageBatch<MolecularTumorBoardQueueMessage> {
  return {
    queue: "test-queue",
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
  } as MessageBatch<MolecularTumorBoardQueueMessage>;
}

function createScheduledEvent(nowMs: number): ScheduledEvent {
  return {
    cron: "*/5 * * * *",
    scheduledTime: nowMs,
    noRetry() {
      // no-op in tests
    },
  } as ScheduledEvent;
}

function buildComprehensiveMockReport(): string {
  const details = Array.from(
    { length: 120 },
    (_, index) =>
      `Detailed clinical context sentence ${index + 1} links pathology and genomics findings to practical care-team discussion points with explicit caveats.`,
  ).join(" ");

  return `## 1. Patient-Friendly Bottom Line
- The profile shows clinically actionable features that should be discussed with the oncology team [1].
- Biomarkers and variants suggest targeted-treatment questions are reasonable [2].
- Some decisions still require confirmation from original reports and physician review [3].

## 2. What We Read In Your Reports (Facts Only)
- Tumor type and pathology context are documented in source OCR text.
- Genomic findings include reported mutation calls and biomarker fields.
- Missing fields are treated as not reported in source text.

## 3. Key Takeaways (What matters most right now)
${details}

## 4. Variant-by-Variant Interpretation (Per Alteration)
${details} [4]

## 5. Pathways and Tumor Biology (How these changes may work together)
${details} [5]

## 6. Treatment Implications
${details} [6]

## 7. Immunotherapy Assessment
${details} [7]

## 8. Cell Therapy Assessment
${details} [8]

## 9. Hereditary / Germline Considerations
${details} [2, 5]

## 10. Clinical Trials
${details} [3, 6]

## 11. Suggested Next Steps + Questions for Your Care Team
${details} [4, 7]

## 12. Missing Data / Uncertainty
${details} [1, 8]

## 13. References
1. NCCN guideline overview (2024). https://www.nccn.org/guidelines
2. ESMO Precision Oncology guidance (2023). https://www.esmo.org/guidelines
3. FDA biomarker labeling resource (2024). https://www.fda.gov/drugs
4. PubMed targeted therapy evidence (2022). https://pubmed.ncbi.nlm.nih.gov/30000001/
5. PubMed resistance mechanism review (2021). https://pubmed.ncbi.nlm.nih.gov/30000002/
6. ClinicalTrials.gov biomarker trial index. https://clinicaltrials.gov/
7. ASCO biomarker update (2023). https://ascopubs.org/
8. EMA oncology medicine guidance (2024). https://www.ema.europa.eu/`;
}

function buildComprehensiveChineseHeadingMockReport(): string {
  const details = Array.from(
    { length: 90 },
    (_, index) =>
      `中文证据${index + 1} 说明 KRAS 通路 生物标志物 检测结果 治疗讨论 风险限制 护理团队 问题准备 [${(index % 8) + 1}]`,
  ).join(" ");

  return `## 1. 通俗结论
${details}

## 2. 我们从你的报告中读到的内容（仅事实）
${details}

## 3. 关键要点（目前最重要的）
${details}

## 4. 逐个变异解读（按每个改变）
${details}

## 5. 通路分析
${details}

## 6. 治疗意义
${details}

## 7. 免疫治疗评估
${details}

## 8. 细胞治疗评估
${details}

## 9. 遗传性癌症风险
${details}

## 10. 临床试验
${details}

## 11. 建议的下一步 + 给护理团队的问题
${details}

## 12. 缺失数据 / 不确定性
${details}

## 13. 参考文献
1. NCCN guideline overview (2024). https://www.nccn.org/guidelines
2. ESMO Precision Oncology guidance (2023). https://www.esmo.org/guidelines
3. FDA biomarker labeling resource (2024). https://www.fda.gov/drugs
4. PubMed targeted therapy evidence (2022). https://pubmed.ncbi.nlm.nih.gov/30000001/
5. PubMed resistance mechanism review (2021). https://pubmed.ncbi.nlm.nih.gov/30000002/
6. ClinicalTrials.gov biomarker trial index. https://clinicaltrials.gov/
7. ASCO biomarker update (2023). https://ascopubs.org/
8. EMA oncology medicine guidance (2024). https://www.ema.europa.eu/`;
}

describe("molecular tumor board worker", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let startMolecularTumorBoardTask: WorkerModule["startMolecularTumorBoardTask"];

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = (await import(
      "~/lib/services/molecular-tumor-board.server"
    )) as WorkerModule;
    startMolecularTumorBoardTask = module.startMolecularTumorBoardTask;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    const { db } = context;
    await db.delete(molecularTumorBoardReports).run();
    await db.delete(analysisLineage).run();
    await db.delete(aiTaskOutputs).run();
    await db.delete(aiTasks).run();
    await db.delete(llmJobs).run();
    await db.delete(documentInsights).run();
    await db.delete(documentProcessingJobs).run();
    await db.delete(documents).run();
    context.queues.molecularTumorBoard.drain();
    context.queues.pdf.drain();
    context.metrics.drain();

    const workerEnv = context.env as Env & {
      MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED?: string;
      MTB_PROMPT_V5?: string;
      MTB_TWO_PASS_EXTRACTION?: string;
      LLM_JOB_RUNTIME_V2_MTB?: string;
    };
    workerEnv.MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED = "true";
    workerEnv.MTB_PROMPT_V5 = "true";
    workerEnv.MTB_TWO_PASS_EXTRACTION = "true";
    workerEnv.LLM_JOB_RUNTIME_V2_MTB = "false";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function seedPatient() {
    const patientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Tumor Board Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    return patientId;
  }

  async function seedDocuments(patientId: string) {
    const now = new Date();

    const pathologyId = randomUUID();
    await context.db.insert(documents).values({
      id: pathologyId,
      patientId,
      title: "Pathology Report",
      documentType: "Pathology",
      status: "ready",
      storageKey: "pathology-key",
      checksum: "checksum-1",
      contentType: "application/pdf",
      sizeBytes: 1024,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const pathologyJobId = randomUUID();
    await context.db.insert(documentProcessingJobs).values({
      id: pathologyJobId,
      documentId: pathologyId,
      patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId: pathologyJobId,
      documentId: pathologyId,
      patientId,
      extractedText: "Pathology findings: Stage II adenocarcinoma.",
      createdAt: now,
      updatedAt: now,
    });

    const genomicsId = randomUUID();
    await context.db.insert(documents).values({
      id: genomicsId,
      patientId,
      title: "Genomics Report",
      documentType: "Genomics",
      status: "ready",
      storageKey: "genomics-key",
      checksum: "checksum-2",
      contentType: "application/pdf",
      sizeBytes: 1024,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const genomicsJobId = randomUUID();
    await context.db.insert(documentProcessingJobs).values({
      id: genomicsJobId,
      documentId: genomicsId,
      patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId: genomicsJobId,
      documentId: genomicsId,
      patientId,
      extractedText: "Genomics findings: KRAS mutation detected.",
      createdAt: now,
      updatedAt: now,
    });

    return {
      pathologyReport: {
        documentId: pathologyId,
        documentInsightId: pathologyJobId,
        sourceJobId: pathologyJobId,
        title: "Pathology Report",
        documentType: "Pathology",
        uploadedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        extractedText: "Pathology findings: Stage II adenocarcinoma.",
      },
      genomicsReport: {
        documentId: genomicsId,
        documentInsightId: genomicsJobId,
        sourceJobId: genomicsJobId,
        title: "Genomics Report",
        documentType: "Genomics",
        uploadedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        extractedText: "Genomics findings: KRAS mutation detected.",
      },
    };
  }

  async function insertInsight(input: {
    patientId: string;
    documentId: string;
    markdown: string;
    updatedAt: Date;
    createdAt?: Date;
    jobId?: string;
  }) {
    const jobId = input.jobId ?? randomUUID();
    const createdAt = input.createdAt ?? input.updatedAt;
    await context.db.insert(documentProcessingJobs).values({
      id: jobId,
      documentId: input.documentId,
      patientId: input.patientId,
      jobType: "ingestion",
      status: "completed",
      queuedAt: createdAt,
      updatedAt: input.updatedAt,
    });
    await context.db.insert(documentInsights).values({
      jobId,
      documentId: input.documentId,
      patientId: input.patientId,
      markdown: input.markdown,
      extractedText: input.markdown,
      createdAt,
      updatedAt: input.updatedAt,
    });
    return jobId;
  }

  it("starts a new structured report when Google Search is enabled for the same sources", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    const env = {
      ...context.env,
      ANALYSIS_REPORT_V2_MTB: "true",
      MTB_STRUCTURED_RESULT_V1: "true",
      GROUNDED_EVIDENCE_V1_MTB: "false",
    };
    const input = {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
      paymentMode: "reserved",
    } as const;
    const original = await startMolecularTumorBoardTask(env, input);
    await context.db
      .update(molecularTumorBoardReports)
      .set({ status: "completed" })
      .where(eq(molecularTumorBoardReports.id, original.taskId));

    env.GROUNDED_EVIDENCE_V1_MTB = "true";
    const grounded = await startMolecularTumorBoardTask(env, input);
    expect(grounded.taskId).not.toBe(original.taskId);
    expect(grounded.status).toBe("queued");
    const repeated = await startMolecularTumorBoardTask(env, input);
    expect(repeated.taskId).toBe(grounded.taskId);
  });

  it("retries stalled MTB research instead of publishing a partial report after timeout", async () => {
    const patientId = await seedPatient();
    const env = {
      ...context.env,
      ANALYSIS_REPORT_V2_MTB: "true",
      MTB_STRUCTURED_RESULT_V1: "false",
      GROUNDED_EVIDENCE_V1_MTB: "true",
      MTB_MAX_PROCESSING_SECONDS: "1",
    };
    const sources = await seedDocuments(patientId);
    sources.genomicsReport.extractedText =
      "KRAS G12D | Classification: Pathogenic\nMSI: Stable";
    const started = await startMolecularTumorBoardTask(env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
      paymentMode: "reserved",
    });
    const collecting = createDeferred<void>();
    const late = createDeferred<Response>();
    const fetcher = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("Unexpected provider request"))
      .mockResolvedValueOnce(
        Response.json({
          candidates: [
            { content: { parts: [{ text: JSON.stringify(mtbExtraction) }] } },
          ],
        }),
      )
      .mockImplementationOnce(() => {
        collecting.resolve();
        return late.promise;
      });
    const [message] = context.queues.molecularTumorBoard.drain();
    const execution = createExecutionContext();
    const ack = vi.fn();
    const retry = vi.fn();
    vi.useFakeTimers();
    try {
      const pending = molecularTumorBoardWorker.queue(
        createMessageBatch(message, { attempts: 1, ack, retry }),
        env,
        execution,
      );
      await collecting.promise;
      await vi.advanceTimersByTimeAsync(1000);
      await pending;
      await execution.flush();
      expect(fetcher.mock.calls[1]?.[1]?.signal?.aborted).toBe(true);
      expect(retry).toHaveBeenCalledWith({ delaySeconds: 15 });
      expect(ack).not.toHaveBeenCalled();
      late.resolve(Response.json({ status: "completed", steps: [] }));
      await vi.advanceTimersByTimeAsync(0);
      const report =
        await context.db.query.molecularTumorBoardReports.findFirst({
          where: eq(molecularTumorBoardReports.id, started.taskId),
        });
      expect(report).toMatchObject({ status: "queued", reportMarkdown: null });
      expect(fetcher).toHaveBeenCalledTimes(2);
      expect(context.queues.pdf.drain()).toEqual([]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("publishes a cited Pathways section from Gemini Google Search in prompt 7", async () => {
    const patientId = await seedPatient();
    const env = {
      ...context.env,
      ANALYSIS_REPORT_V2_MTB: "true",
      MTB_STRUCTURED_RESULT_V1: "false",
      GROUNDED_EVIDENCE_V1_MTB: "true",
    };
    const sources = await seedDocuments(patientId);
    sources.genomicsReport.extractedText =
      "KRAS G12D | Classification: Pathogenic\nMSI: Stable";
    const started = await startMolecularTumorBoardTask(env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
      paymentMode: "reserved",
    });
    const passage = "The study described a resistance mechanism.";
    const url = "https://example.org/study";
    const contentResponse = (value: unknown) =>
      Response.json({
        candidates: [{ content: { parts: [{ text: JSON.stringify(value) }] } }],
      });
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("Unexpected provider request"))
      .mockResolvedValueOnce(contentResponse(mtbExtraction))
      .mockResolvedValueOnce(
        Response.json({
          status: "completed",
          steps: [
            {
              type: "google_search_call",
              arguments: { queries: ["resistance evidence"] },
            },
            {
              type: "model_output",
              content: [
                {
                  type: "text",
                  text: passage,
                  annotations: [
                    {
                      type: "url_citation",
                      title: "Study",
                      url,
                      start_index: 0,
                      end_index: passage.length,
                    },
                  ],
                },
              ],
            },
          ],
        }),
      )
      .mockResolvedValueOnce(
        contentResponse({
          claims: [{ spanRefs: ["span:1"], topic: "resistance" }],
        }),
      );
    const [message] = context.queues.molecularTumorBoard.drain();
    const execution = createExecutionContext();
    await molecularTumorBoardWorker.queue(
      createMessageBatch(message, {
        attempts: 1,
        ack: vi.fn(),
        retry: vi.fn(),
      }),
      env,
      execution,
    );
    await execution.flush();
    const [endpoint, request] = fetchSpy.mock.calls[1] ?? [];
    expect(endpoint).toBe(
      "https://generativelanguage.googleapis.com/v1beta/interactions",
    );
    expect(JSON.parse(String(request?.body))).toMatchObject({
      tools: [{ type: "google_search" }],
      store: false,
    });
    const report = await context.db.query.molecularTumorBoardReports.findFirst({
      where: eq(molecularTumorBoardReports.id, started.taskId),
    });
    expect(report?.status).toBe("completed");
    expect(JSON.parse(report?.metadata ?? "{}").groundingStatus).toBe(
      "verified",
    );
    expect(report?.reportMarkdown).toContain(
      `Pathways and Tumor Biology (How these changes may work together)\n\n- ${passage} [1]`,
    );
    expect(report?.reportMarkdown).toContain(`[Study](${url})`);
  });

  it("blocks oversized two-role source packages before generation or publication", async () => {
    const env = {
      ...context.env,
      MTB_STRUCTURED_RESULT_V1: "true",
      ANALYSIS_REPORT_V2_MTB: "true",
    };
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    sources.pathologyReport.extractedText += " A".repeat(25000);
    sources.genomicsReport.extractedText += "\nUNIQUE LATE GENOMIC FACT";
    const started = await startMolecularTumorBoardTask(env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });
    const request = vi
      .spyOn(globalThis, "fetch")
      .mockRejectedValue(new Error("No provider requests expected"));
    const [message] = context.queues.molecularTumorBoard.drain();
    const execution = createExecutionContext();
    const retry = vi.fn();
    await molecularTumorBoardWorker.queue(
      createMessageBatch(message, { attempts: 1, ack: vi.fn(), retry }),
      env,
      execution,
    );
    await execution.flush();
    const report = await context.db.query.molecularTumorBoardReports.findFirst({
      where: eq(molecularTumorBoardReports.id, started.taskId),
    });
    expect(report?.status).toBe("failed");
    expect(report?.structuredResult).toBeFalsy();
    expect(report?.reportManifest).toBeFalsy();
    expect(request).not.toHaveBeenCalled();
    expect(retry).not.toHaveBeenCalled();
  });

  it.each([false, true])(
    "honors queued record-only v8 after enabling search and skips interpretation for unbound identities=%s",
    async (fallback) => {
      const env = context.env as Env & {
        MTB_STRUCTURED_RESULT_V1?: string;
        ANALYSIS_REPORT_V2_MTB?: string;
        GROUNDED_EVIDENCE_V1_MTB?: string;
      };
      const previous = {
        structured: env.MTB_STRUCTURED_RESULT_V1,
        v2: env.ANALYSIS_REPORT_V2_MTB,
        grounding: env.GROUNDED_EVIDENCE_V1_MTB,
      };
      env.MTB_STRUCTURED_RESULT_V1 = "true";
      env.ANALYSIS_REPORT_V2_MTB = "true";
      env.GROUNDED_EVIDENCE_V1_MTB = "false";
      try {
        const patientId = await seedPatient();
        const sources = await seedDocuments(patientId);
        const extraction = structuredClone(mtbExtraction);
        extraction.alterations.snvIndel = [
          { gene: "KRAS", alteration: "G12D" },
        ];
        if (!fallback)
          sources.genomicsReport.extractedText = "KRAS G12D\nMSI: Stable";
        const started = await startMolecularTumorBoardTask(env, {
          patientId,
          userRole: "patient",
          sources,
          language: "en",
        });
        const r = mtbResultFixture();
        const interpretation = {
          summary: r.summary,
          alterations: r.alterations.map(({ id, tier, clinicalNotes }) => ({
            id,
            tier,
            clinicalNotes,
          })),
          discussionItems: r.discussionItems,
          limitations: r.limitations,
        };
        const response = (text: string) =>
          new Response(
            JSON.stringify({
              candidates: [{ content: { parts: [{ text }] } }],
            }),
            { status: 200, headers: { "content-type": "application/json" } },
          );
        const fetchSpy = vi
          .spyOn(globalThis, "fetch")
          .mockRejectedValue(new Error("Unexpected provider request"))
          .mockResolvedValueOnce(response(JSON.stringify(extraction)))
          .mockResolvedValueOnce(
            response(fallback ? "invalid" : JSON.stringify(interpretation)),
          );
        const [message] = context.queues.molecularTumorBoard.drain();
        env.GROUNDED_EVIDENCE_V1_MTB = "true";
        const ack = vi.fn();
        const retry = vi.fn();
        const execution = createExecutionContext();
        await molecularTumorBoardWorker.queue(
          createMessageBatch(message, { attempts: 1, ack, retry }),
          env,
          execution,
        );
        await execution.flush();
        const report =
          await context.db.query.molecularTumorBoardReports.findFirst({
            where: eq(molecularTumorBoardReports.id, started.taskId),
          });
        expect(report?.status).toBe("completed");
        expect(report?.promptVersion).toBe(8);
        expect(report?.resultSchema).toBe("mtb-result/v1");
        // Only a proven source row can appear in any published projection.
        const manifest = JSON.parse(report?.reportManifest ?? "{}");
        expect(manifest.assessmentStatus).toBe("partial");
        expect(manifest.keyFindings).toHaveLength(fallback ? 0 : 2);
        const result = parseMtbResult(report?.structuredResult);
        expect(result?.alterations).toHaveLength(fallback ? 0 : 1);
        if (fallback) {
          expect(result?.biomarkers).toEqual([]);
          expect(report?.reportMarkdown).not.toContain("KRAS");
          expect(result?.dataGaps.length).toBeGreaterThan(0);
        }
        expect(report?.reportMarkdown).toContain("## Molecular alterations");
        expect(report?.reportMarkdown).not.toContain("## 10. Clinical Trials");
        const output = await context.db.query.aiTaskOutputs.findFirst({
          where: eq(aiTaskOutputs.taskId, started.taskId),
        });
        expect(JSON.parse(output?.result ?? "{}").structuredResult.schema).toBe(
          "mtb-result/v1",
        );
        const service = await import(
          "~/lib/services/molecular-tumor-board.server"
        );
        const tasks = await service.listMolecularTumorBoardTasks(patientId);
        expect(tasks[0]?.structuredResult?.alterations).toHaveLength(
          fallback ? 0 : 1,
        );
        expect(fetchSpy).toHaveBeenCalledTimes(fallback ? 1 : 2);
        expect(retry).not.toHaveBeenCalled();
        expect(ack).toHaveBeenCalled();
      } finally {
        env.MTB_STRUCTURED_RESULT_V1 = previous.structured;
        env.ANALYSIS_REPORT_V2_MTB = previous.v2;
        env.GROUNDED_EVIDENCE_V1_MTB = previous.grounding;
      }
    },
  );

  it.each(["legacy", "canonical"])(
    "fails and refunds a queued task before R2 or model access when release is unapproved (%s)",
    async (delivery) => {
      Object.assign(context.env, {
        LLM_JOB_RUNTIME_V2_MTB: String(delivery === "canonical"),
      });
      const patientId = await seedPatient();
      const sources = await seedDocuments(patientId);
      const started = await startMolecularTumorBoardTask(context.env, {
        patientId,
        userRole: "patient",
        sources,
        language: "en",
      });
      const [queueMessage] = context.queues.molecularTumorBoard.drain();
      expect(queueMessage).toBeTruthy();

      const paymentBefore = await context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.jobId, started.taskId),
      });
      expect(["free_trial", "reserved"]).toContain(
        paymentBefore?.paymentStatus,
      );

      context.env.MOLECULAR_TUMOR_BOARD_RELEASE_APPROVED = "false";
      const r2GetSpy = vi.spyOn(context.env.R2, "get");
      const fetchSpy = vi.spyOn(globalThis, "fetch");
      const ack = vi.fn();
      const retry = vi.fn();
      const batch = createMessageBatch(
        queueMessage as MolecularTumorBoardQueueMessage,
        { attempts: 1, ack, retry },
      );

      const execution = createExecutionContext();
      await molecularTumorBoardWorker.queue(batch, context.env, execution);
      await execution.flush();

      expect(ack).toHaveBeenCalledTimes(1);
      expect(retry).not.toHaveBeenCalled();
      expect(r2GetSpy).not.toHaveBeenCalled();
      expect(fetchSpy).not.toHaveBeenCalled();

      const task = await context.db.query.aiTasks.findFirst({
        where: eq(aiTasks.id, started.taskId),
      });
      const report =
        await context.db.query.molecularTumorBoardReports.findFirst({
          where: eq(molecularTumorBoardReports.id, started.taskId),
        });
      const paymentAfter = await context.db.query.jobPaymentRecords.findFirst({
        where: eq(jobPaymentRecords.jobId, started.taskId),
      });

      expect(task).toMatchObject({
        status: "failed",
        lastError: "mtb_provider_error",
      });
      expect(report).toMatchObject({
        status: "failed",
        lastError: "mtb_provider_error",
      });
      expect(paymentAfter?.paymentStatus).toBe("refunded");
    },
  );

  it.each(["legacy", "canonical"])(
    "retries and clears startedAt/status on Gemini 429 (%s)",
    async (delivery) => {
      Object.assign(context.env, {
        LLM_JOB_RUNTIME_V2_MTB: String(delivery === "canonical"),
      });
      const patientId = await seedPatient();
      const sources = await seedDocuments(patientId);

      const started = await startMolecularTumorBoardTask(context.env, {
        patientId,
        userRole: "patient",
        sources,
        language: "en",
      });

      expect(started.status).toBe("queued");
      const [queueMessage] = context.queues.molecularTumorBoard.drain();
      expect(queueMessage).toBeTruthy();

      const fetchHost = globalThis as unknown as { fetch: typeof fetch };
      vi.spyOn(fetchHost, "fetch").mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              message: "Over quota",
              code: 429,
              status: "RESOURCE_EXHAUSTED",
            },
          }),
          { status: 429, headers: { "content-type": "application/json" } },
        ),
      );

      const ack = vi.fn();
      const retry = vi.fn();
      const batch = createMessageBatch(
        queueMessage as MolecularTumorBoardQueueMessage,
        {
          attempts: 1,
          ack,
          retry,
        },
      );

      const execution = createExecutionContext();
      await molecularTumorBoardWorker.queue(batch, context.env, execution);
      await execution.flush();

      expect(retry).toHaveBeenCalledWith({ delaySeconds: 15 });
      expect(ack).not.toHaveBeenCalled();

      const [task] = await context.db
        .select()
        .from(aiTasks)
        .where(eq(aiTasks.id, started.taskId))
        .limit(1);
      expect(task?.status).toBe("queued");
      expect(task?.startedAt).toBeNull();

      const [report] = await context.db
        .select()
        .from(molecularTumorBoardReports)
        .where(eq(molecularTumorBoardReports.id, started.taskId))
        .limit(1);
      expect(report?.status).toBe("queued");
      expect(report?.startedAt).toBeNull();
    },
  );

  it.each(["direct", "retry", "refresh"])(
    "publishes the verified source hash and drops unsupported discussion quotes for %s execution identities",
    async (kind) => {
      const env = {
        ...context.env,
        LLM_JOB_RUNTIME_V2_MTB: "true",
        MTB_STRUCTURED_RESULT_V1: "true",
        ANALYSIS_REPORT_V2_MTB: "true",
        GROUNDED_EVIDENCE_V1_MTB: "false",
      };
      const patientId = await seedPatient();
      const sources = await seedDocuments(patientId);
      sources.genomicsReport.extractedText = "KRAS G12D\nMSI: Stable";
      const started = await startMolecularTumorBoardTask(env, {
        patientId,
        userRole: "patient",
        sources,
        language: "en",
      });
      const receipt =
        await context.db.query.molecularTumorBoardReports.findFirst({
          where: eq(molecularTumorBoardReports.id, started.taskId),
        });
      expect(receipt?.inputHash).toMatch(/^[a-f0-9]{64}$/u);
      if (kind !== "direct") {
        // Vary only the execution key; generation, source and report remain pinned.
        await context.db
          .update(aiTasks)
          .set({
            idempotencyKey:
              kind === "refresh"
                ? "case-refresh-item:" + started.taskId
                : receipt?.inputHash + ":retry-" + started.taskId,
          })
          .where(eq(aiTasks.id, started.taskId));
      }
      const extraction = structuredClone(mtbExtraction);
      extraction.alterations.snvIndel = [{ gene: "KRAS", alteration: "G12D" }];
      const r = mtbResultFixture();
      const marker = "Unsupported discussion wording";
      const interpretation = {
        summary: r.summary,
        alterations: r.alterations.map(({ id, tier, clinicalNotes }) => ({
          id,
          tier,
          clinicalNotes,
        })),
        discussionItems: [
          {
            id: "discussion",
            question: marker,
            alterationIds: ["snv_indel-1"],
            evidence: [
              { sourceRef: "patient:genomics", locator: "L1", quote: marker },
            ],
          },
        ],
        limitations: r.limitations,
      };
      const response = (data: unknown) =>
        Response.json({
          candidates: [
            { content: { parts: [{ text: JSON.stringify(data) }] } },
          ],
        });
      vi.spyOn(globalThis, "fetch")
        .mockRejectedValue(new Error("Unexpected request"))
        .mockResolvedValueOnce(response(extraction))
        .mockResolvedValueOnce(response(interpretation));
      const [message] = context.queues.molecularTumorBoard.drain();
      const execution = createExecutionContext();
      await molecularTumorBoardWorker.queue(
        createMessageBatch(message, {
          attempts: 1,
          ack: vi.fn(),
          retry: vi.fn(),
        }),
        env,
        execution,
      );
      await execution.flush();
      const report =
        await context.db.query.molecularTumorBoardReports.findFirst({
          where: eq(molecularTumorBoardReports.id, started.taskId),
        });
      expect(report?.status).toBe("completed");
      expect(
        JSON.parse(report?.reportManifest ?? "{}").inputSnapshot.contentHash,
      ).toBe(receipt?.inputHash);
      expect(report?.reportMarkdown).toContain("KRAS");
      expect(JSON.stringify(report)).not.toContain(marker);
      const summary = await (
        await import("~/lib/services/molecular-tumor-board.server")
      ).listMolecularTumorBoardTasks(patientId);
      expect(
        summary[0]?.structuredResult?.discussionItems[0]?.evidence,
      ).toEqual([]);
      expect(JSON.stringify(summary)).not.toContain(marker);
      expect(
        (await context.db.select().from(analysisLineage)).map(
          (row) => row.contextHash,
        ),
      ).toEqual([receipt?.inputHash, receipt?.inputHash]);
      expect(
        JSON.stringify(await context.db.select().from(aiTasks)),
      ).not.toContain(marker);
    },
  );

  it("processes canonical llm queue jobs when runtime-v2 is on", async () => {
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_MTB?: string }
    ).LLM_JOB_RUNTIME_V2_MTB = "true";
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);

    const started = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    const [queueMessage] = context.queues.molecularTumorBoard.drain();
    const canonicalMessage = assertLlmJobQueueMessage(queueMessage);
    expect(canonicalMessage.jobId).toBe(started.taskId);
    expect(canonicalMessage.worker).toBe("molecular-tumor-board");

    const fetchHost = globalThis as unknown as { fetch: typeof fetch };
    vi.spyOn(fetchHost, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: buildComprehensiveMockReport() }],
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(canonicalMessage, {
      attempts: 1,
      ack,
      retry,
    });

    const execution = createExecutionContext();
    await molecularTumorBoardWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(retry).not.toHaveBeenCalled();
    expect(ack).toHaveBeenCalledTimes(1);

    const [canonicalJob] = await context.db
      .select({
        status: llmJobs.status,
      })
      .from(llmJobs)
      .where(eq(llmJobs.id, started.taskId))
      .limit(1);
    expect(canonicalJob?.status).toBe("completed");

    const [task] = await context.db
      .select()
      .from(aiTasks)
      .where(eq(aiTasks.id, started.taskId))
      .limit(1);
    const [report] = await context.db
      .select()
      .from(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.id, started.taskId))
      .limit(1);

    expect(task?.status).toBe("completed");
    expect(report?.status).toBe("completed");
  });

  it("accepts one combined document for both roles and records its lineage once", async () => {
    const patientId = await seedPatient();
    const seededSources = await seedDocuments(patientId);
    const combinedText =
      "Pathology shows adenocarcinoma. NGS sequencing detected a KRAS mutation.";
    const combinedSource = {
      ...seededSources.pathologyReport,
      extractedText: combinedText,
    };
    await context.db
      .update(documentInsights)
      .set({ extractedText: combinedText })
      .where(eq(documentInsights.documentId, combinedSource.documentId));

    const started = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources: {
        pathologyReport: combinedSource,
        genomicsReport: combinedSource,
      },
      language: "en",
    });
    const [queueMessage] = context.queues.molecularTumorBoard.drain();
    expect(queueMessage).toBeTruthy();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: buildComprehensiveMockReport() }],
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(
      queueMessage as MolecularTumorBoardQueueMessage,
      { attempts: 1, ack, retry },
    );
    const execution = createExecutionContext();

    await molecularTumorBoardWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(retry).not.toHaveBeenCalled();
    expect(ack).toHaveBeenCalledTimes(1);
    const report = await context.db.query.molecularTumorBoardReports.findFirst({
      where: eq(molecularTumorBoardReports.id, started.taskId),
    });
    expect(report).toMatchObject({
      status: "completed",
      pathologyDocumentId: combinedSource.documentId,
      genomicsDocumentId: combinedSource.documentId,
    });
    const lineage = await context.db
      .select()
      .from(analysisLineage)
      .where(eq(analysisLineage.analysisRunId, started.taskId));
    expect(lineage).toEqual([
      expect.objectContaining({
        documentId: combinedSource.documentId,
      }),
    ]);
  });

  it("uses localized Chinese headings for prompt-v5 reports", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);

    const started = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "zh",
    });

    const [queueMessage] = context.queues.molecularTumorBoard.drain();
    expect(queueMessage).toBeTruthy();

    const fetchHost = globalThis as unknown as { fetch: typeof fetch };
    const fetchSpy = vi.spyOn(fetchHost, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: buildComprehensiveChineseHeadingMockReport() }],
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(
      queueMessage as MolecularTumorBoardQueueMessage,
      {
        attempts: 1,
        ack,
        retry,
      },
    );

    const execution = createExecutionContext();
    await molecularTumorBoardWorker.queue(batch, context.env, execution);
    await execution.flush();

    const requestBody = String(fetchSpy.mock.calls[0]?.[1]?.body ?? "");
    expect(requestBody).toContain("Chinese");
    expect(requestBody).not.toContain("Keep all markdown headings in English");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(retry).not.toHaveBeenCalled();
    expect(ack).toHaveBeenCalled();

    const [report] = await context.db
      .select()
      .from(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.id, started.taskId))
      .limit(1);

    expect(report?.status).toBe("completed");
    expect(report?.language).toBe("zh");
    expect(report?.reportMarkdown).toContain("## 1. 通俗结论");
    expect(report?.reportMarkdown).toContain("## 13. 参考文献");
    expect(report?.reportMarkdown).not.toContain(
      "Patient-Friendly Bottom Line",
    );

    const pdfQueue = context.queues.pdf.drain();
    expect(pdfQueue[0]).toMatchObject({
      reportType: "mtb",
      reportId: started.taskId,
      patientId,
      language: "zh",
    });
  });

  it("pins the authorized source revision despite later insight changes", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    const olderInsightAt = new Date(Date.now() - 10_000);
    const newerInsightAt = new Date(Date.now() + 10_000);
    const equalTimestampInsightAt = new Date(Date.now() + 20_000);

    await insertInsight({
      patientId,
      documentId: sources.pathologyReport.documentId,
      markdown: "OLDER PATHOLOGY TEXT",
      updatedAt: olderInsightAt,
    });
    await insertInsight({
      patientId,
      documentId: sources.pathologyReport.documentId,
      markdown: "NEWER PATHOLOGY TEXT",
      updatedAt: newerInsightAt,
    });
    await insertInsight({
      patientId,
      documentId: sources.pathologyReport.documentId,
      markdown: "EQUAL TIMESTAMP PATHOLOGY OLDER JOB TEXT",
      updatedAt: equalTimestampInsightAt,
      createdAt: equalTimestampInsightAt,
      jobId: "mtb-tie-a-pathology",
    });
    await insertInsight({
      patientId,
      documentId: sources.pathologyReport.documentId,
      markdown: "EQUAL TIMESTAMP PATHOLOGY NEWER JOB TEXT",
      updatedAt: equalTimestampInsightAt,
      createdAt: equalTimestampInsightAt,
      jobId: "mtb-tie-z-pathology",
    });
    const pathologyMarkdownKey = `insights/${patientId}/${sources.pathologyReport.documentId}/mtb-tie-z-pathology.md`;
    await context.env.R2.put(
      pathologyMarkdownKey,
      "R2 PATHOLOGY ARTIFACT TEXT",
    );
    await context.db
      .update(documentInsights)
      .set({
        markdown: null,
        extractedText: null,
        markdownStorageKey: pathologyMarkdownKey,
      })
      .where(eq(documentInsights.jobId, "mtb-tie-z-pathology"));
    await insertInsight({
      patientId,
      documentId: sources.genomicsReport.documentId,
      markdown: "OLDER GENOMICS TEXT",
      updatedAt: olderInsightAt,
    });
    await insertInsight({
      patientId,
      documentId: sources.genomicsReport.documentId,
      markdown: "NEWER GENOMICS TEXT",
      updatedAt: newerInsightAt,
      jobId: "mtb-newer-genomics",
    });
    const genomicsMarkdownKey = `insights/${patientId}/${sources.genomicsReport.documentId}/mtb-newer-genomics.md`;
    await context.env.R2.put(genomicsMarkdownKey, "R2 GENOMICS ARTIFACT TEXT");
    await context.db
      .update(documentInsights)
      .set({
        markdown: null,
        extractedText: null,
        markdownStorageKey: genomicsMarkdownKey,
      })
      .where(eq(documentInsights.jobId, "mtb-newer-genomics"));
    await insertInsight({
      patientId,
      documentId: sources.pathologyReport.documentId,
      markdown: " ",
      updatedAt: new Date(Date.now() + 30_000),
      jobId: "mtb-empty-newest-pathology",
    });

    const started = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    const [queueMessage] = context.queues.molecularTumorBoard.drain();
    expect(queueMessage).toBeTruthy();

    const fetchHost = globalThis as unknown as { fetch: typeof fetch };
    const fetchResponse = createDeferred<Response>();
    const fetchSpy = vi
      .spyOn(fetchHost, "fetch")
      .mockReturnValueOnce(fetchResponse.promise);

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(
      queueMessage as MolecularTumorBoardQueueMessage,
      {
        attempts: 1,
        ack,
        retry,
      },
    );

    const execution = createExecutionContext();
    const queuePromise = molecularTumorBoardWorker.queue(
      batch,
      context.env,
      execution,
    );
    await vi.waitFor(() => expect(fetchSpy).toHaveBeenCalledTimes(1));
    await insertInsight({
      patientId,
      documentId: sources.pathologyReport.documentId,
      markdown: "RACY NEWEST PATHOLOGY TEXT",
      updatedAt: new Date(Date.now() + 60_000),
      jobId: "mtb-racy-newest-pathology",
    });
    fetchResponse.resolve(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: buildComprehensiveMockReport() }],
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    await queuePromise;
    await execution.flush();

    const requestBody = String(fetchSpy.mock.calls[0]?.[1]?.body ?? "");
    expect(requestBody).toContain(sources.pathologyReport.extractedText);
    expect(requestBody).not.toContain("R2 PATHOLOGY ARTIFACT TEXT");
    expect(requestBody).toContain(sources.genomicsReport.extractedText);
    expect(requestBody).not.toContain("R2 GENOMICS ARTIFACT TEXT");
    expect(requestBody).not.toContain(
      "EQUAL TIMESTAMP PATHOLOGY NEWER JOB TEXT",
    );
    expect(requestBody).not.toContain("NEWER GENOMICS TEXT");
    expect(requestBody).not.toContain("OLDER PATHOLOGY TEXT");
    expect(requestBody).not.toContain(
      "EQUAL TIMESTAMP PATHOLOGY OLDER JOB TEXT",
    );
    expect(requestBody).not.toContain("OLDER GENOMICS TEXT");
    expect(requestBody).not.toContain("RACY NEWEST PATHOLOGY TEXT");
    expect(retry).not.toHaveBeenCalled();
    expect(ack).toHaveBeenCalledTimes(1);

    const [report] = await context.db
      .select()
      .from(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.id, started.taskId))
      .limit(1);
    expect(report?.status).toBe("completed");

    const lineage = await context.db
      .select()
      .from(analysisLineage)
      .where(eq(analysisLineage.analysisRunId, started.taskId));
    expect(lineage).toEqual([
      expect.objectContaining({
        patientId,
        analysisType: "molecular_tumor_board",
        analysisRunId: started.taskId,
        contextHash: report?.inputHash,
        documentId: sources.pathologyReport.documentId,
        documentInsightId: sources.pathologyReport.documentInsightId,
        sourceJobId: sources.pathologyReport.sourceJobId,
      }),
      expect.objectContaining({
        patientId,
        analysisType: "molecular_tumor_board",
        analysisRunId: started.taskId,
        contextHash: report?.inputHash,
        documentId: sources.genomicsReport.documentId,
        documentInsightId: sources.genomicsReport.documentInsightId,
        sourceJobId: sources.genomicsReport.sourceJobId,
      }),
    ]);
  });

  it.each(["rate-limit", "deadline"])(
    "completes successfully after a %s retry",
    async (failure) => {
      const patientId = await seedPatient();
      const sources = await seedDocuments(patientId);

      const started = await startMolecularTumorBoardTask(context.env, {
        patientId,
        userRole: "patient",
        sources,
        language: "en",
      });

      expect(started.status).toBe("queued");
      const [queueMessage] = context.queues.molecularTumorBoard.drain();
      expect(queueMessage).toBeTruthy();

      const fetchHost = globalThis as unknown as { fetch: typeof fetch };
      const fetchSpy = vi.spyOn(fetchHost, "fetch");
      let signal: AbortSignal | null = null;
      const stale = createDeferred<Response>();
      if (failure === "deadline") {
        Object.assign(context.env, { MTB_MAX_PROCESSING_SECONDS: "1" });
        fetchSpy.mockImplementationOnce((input, init) => {
          signal =
            init?.signal ?? (input instanceof Request ? input.signal : null);
          return stale.promise;
        });
      } else {
        fetchSpy.mockResolvedValueOnce(
          Response.json(
            {
              error: {
                message: "Over quota",
                code: 429,
                status: "RESOURCE_EXHAUSTED",
              },
            },
            { status: 429 },
          ),
        );
      }
      fetchSpy.mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    {
                      text: buildComprehensiveMockReport(),
                    },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );

      const firstAck = vi.fn();
      const firstRetry = vi.fn();
      const firstBatch = createMessageBatch(
        queueMessage as MolecularTumorBoardQueueMessage,
        {
          attempts: 1,
          ack: firstAck,
          retry: firstRetry,
        },
      );

      const execution = createExecutionContext();
      await molecularTumorBoardWorker.queue(firstBatch, context.env, execution);
      await execution.flush();

      expect(firstRetry).toHaveBeenCalledWith({ delaySeconds: 15 });
      expect(firstAck).not.toHaveBeenCalled();

      if (failure === "deadline") {
        expect(signal).toMatchObject({ aborted: true });
        stale.resolve(
          Response.json({
            candidates: [{ content: { parts: [{ text: "late report" }] } }],
          }),
        );
        const [beforeRetry] = await context.db
          .select()
          .from(molecularTumorBoardReports)
          .where(eq(molecularTumorBoardReports.id, started.taskId))
          .limit(1);
        expect(beforeRetry?.status).toBe("queued");
        expect(beforeRetry?.reportMarkdown).toBeNull();
        delete (context.env as { MTB_MAX_PROCESSING_SECONDS?: string })
          .MTB_MAX_PROCESSING_SECONDS;
      }

      const secondAck = vi.fn();
      const secondRetry = vi.fn();
      const secondBatch = createMessageBatch(
        queueMessage as MolecularTumorBoardQueueMessage,
        {
          attempts: 2,
          ack: secondAck,
          retry: secondRetry,
        },
      );

      const execution2 = createExecutionContext();
      await molecularTumorBoardWorker.queue(
        secondBatch,
        context.env,
        execution2,
      );
      await execution2.flush();

      expect(secondRetry).not.toHaveBeenCalled();
      expect(secondAck).toHaveBeenCalled();

      const [task] = await context.db
        .select()
        .from(aiTasks)
        .where(eq(aiTasks.id, started.taskId))
        .limit(1);
      expect(task?.status).toBe("completed");
      expect(task?.startedAt).not.toBeNull();
      expect(task?.completedAt).not.toBeNull();

      const [report] = await context.db
        .select()
        .from(molecularTumorBoardReports)
        .where(eq(molecularTumorBoardReports.id, started.taskId))
        .limit(1);
      expect(report?.status).toBe("completed");
      expect(report?.reportMarkdown).toContain("Patient-Friendly Bottom Line");
    },
  );

  it.each(["legacy", "canonical"])(
    "ignores stale completion from an attempt reclaimed by the sweeper (%s)",
    async (delivery) => {
      Object.assign(context.env, {
        LLM_JOB_RUNTIME_V2_MTB: String(delivery === "canonical"),
      });
      const patientId = await seedPatient();
      const sources = await seedDocuments(patientId);

      const started = await startMolecularTumorBoardTask(context.env, {
        patientId,
        userRole: "patient",
        sources,
        language: "en",
      });

      const [queueMessage] = context.queues.molecularTumorBoard.drain();
      expect(queueMessage).toBeTruthy();

      const fetchStarted = createDeferred<void>();
      const fetchResponse = createDeferred<Response>();
      const fetchHost = globalThis as unknown as { fetch: typeof fetch };
      vi.spyOn(fetchHost, "fetch").mockImplementationOnce(() => {
        fetchStarted.resolve();
        return fetchResponse.promise;
      });

      const ack = vi.fn();
      const retry = vi.fn();
      const batch = createMessageBatch(
        queueMessage as MolecularTumorBoardQueueMessage,
        {
          attempts: 1,
          ack,
          retry,
        },
      );

      const execution = createExecutionContext();
      const processing = molecularTumorBoardWorker.queue(
        batch,
        context.env,
        execution,
      );

      await fetchStarted.promise;

      const reclaimedAt = new Date();
      if (delivery === "canonical") {
        await context.db
          .update(llmJobs)
          .set({ status: "queued", traceId: null, leaseExpiresAt: null })
          .where(eq(llmJobs.id, started.taskId));
      }

      await context.db
        .update(aiTasks)
        .set({
          status: "queued",
          attempts: 0,
          traceId: null,
          startedAt: null,
          completedAt: null,
          queuedAt: reclaimedAt,
          updatedAt: reclaimedAt,
        })
        .where(eq(aiTasks.id, started.taskId));
      await context.db
        .update(molecularTumorBoardReports)
        .set({
          status: "queued",
          startedAt: null,
          completedAt: null,
          updatedAt: reclaimedAt,
        })
        .where(eq(molecularTumorBoardReports.id, started.taskId));

      fetchResponse.resolve(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: buildComprehensiveMockReport() }],
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );

      await processing;
      await execution.flush();

      const [task] = await context.db
        .select()
        .from(aiTasks)
        .where(eq(aiTasks.id, started.taskId))
        .limit(1);
      const [report] = await context.db
        .select()
        .from(molecularTumorBoardReports)
        .where(eq(molecularTumorBoardReports.id, started.taskId))
        .limit(1);

      expect(ack).toHaveBeenCalledTimes(1);
      expect(retry).not.toHaveBeenCalled();
      expect(task?.status).toBe("queued");
      expect(task?.attempts).toBe(0);
      expect(task?.traceId).toBeNull();
      expect(report?.status).toBe("queued");
      expect(context.queues.pdf.drain()).toHaveLength(0);
    },
  );

  it.each(["legacy", "canonical"])(
    "ignores stale permanent failure from an attempt reclaimed by the sweeper (%s)",
    async (delivery) => {
      Object.assign(context.env, {
        LLM_JOB_RUNTIME_V2_MTB: String(delivery === "canonical"),
      });
      const patientId = await seedPatient();
      const sources = await seedDocuments(patientId);

      const started = await startMolecularTumorBoardTask(context.env, {
        patientId,
        userRole: "patient",
        sources,
        language: "en",
      });

      const [queueMessage] = context.queues.molecularTumorBoard.drain();
      expect(queueMessage).toBeTruthy();

      const fetchStarted = createDeferred<void>();
      const fetchResponse = createDeferred<Response>();
      const fetchHost = globalThis as unknown as { fetch: typeof fetch };
      vi.spyOn(fetchHost, "fetch").mockImplementationOnce(() => {
        fetchStarted.resolve();
        return fetchResponse.promise;
      });

      const ack = vi.fn();
      const retry = vi.fn();
      const batch = createMessageBatch(
        queueMessage as MolecularTumorBoardQueueMessage,
        {
          attempts: 1,
          ack,
          retry,
        },
      );

      const execution = createExecutionContext();
      const processing = molecularTumorBoardWorker.queue(
        batch,
        context.env,
        execution,
      );

      await fetchStarted.promise;

      const reclaimedAt = new Date();
      if (delivery === "canonical") {
        await context.db
          .update(llmJobs)
          .set({ status: "queued", traceId: null, leaseExpiresAt: null })
          .where(eq(llmJobs.id, started.taskId));
      }

      await context.db
        .update(aiTasks)
        .set({
          status: "queued",
          attempts: 0,
          traceId: null,
          startedAt: null,
          completedAt: null,
          queuedAt: reclaimedAt,
          updatedAt: reclaimedAt,
        })
        .where(eq(aiTasks.id, started.taskId));
      await context.db
        .update(molecularTumorBoardReports)
        .set({
          status: "queued",
          startedAt: null,
          completedAt: null,
          updatedAt: reclaimedAt,
        })
        .where(eq(molecularTumorBoardReports.id, started.taskId));

      fetchResponse.resolve(
        new Response(
          JSON.stringify({
            error: {
              message: "Bad request",
              code: 400,
              status: "INVALID_ARGUMENT",
            },
          }),
          { status: 400, headers: { "content-type": "application/json" } },
        ),
      );

      await processing;
      await execution.flush();

      const [task] = await context.db
        .select()
        .from(aiTasks)
        .where(eq(aiTasks.id, started.taskId))
        .limit(1);
      const [report] = await context.db
        .select()
        .from(molecularTumorBoardReports)
        .where(eq(molecularTumorBoardReports.id, started.taskId))
        .limit(1);

      expect(ack).toHaveBeenCalledTimes(1);
      expect(retry).not.toHaveBeenCalled();
      expect(task?.status).toBe("queued");
      expect(task?.attempts).toBe(0);
      expect(task?.traceId).toBeNull();
      expect(report?.status).toBe("queued");
    },
  );

  it("publishes an explicitly partial report when extraction has no usable facts", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);

    const started = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    const [queueMessage] = context.queues.molecularTumorBoard.drain();
    expect(queueMessage).toBeTruthy();

    const fetchHost = globalThis as unknown as { fetch: typeof fetch };
    const fetchSpy = vi
      .spyOn(fetchHost, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [
                    { text: "## 1. Patient-Friendly Bottom Line\nShort." },
                  ],
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: buildComprehensiveMockReport() }],
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(
      queueMessage as MolecularTumorBoardQueueMessage,
      {
        attempts: 1,
        ack,
        retry,
      },
    );

    const execution = createExecutionContext();
    await molecularTumorBoardWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(retry).not.toHaveBeenCalled();
    expect(ack).toHaveBeenCalled();

    const [task] = await context.db
      .select()
      .from(aiTasks)
      .where(eq(aiTasks.id, started.taskId))
      .limit(1);
    expect(task?.status).toBe("completed");

    const [report] = await context.db
      .select()
      .from(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.id, started.taskId))
      .limit(1);
    expect(report?.status).toBe("completed");
    expect(report?.reportMarkdown).toContain("Patient-Friendly Bottom Line");
    expect(report?.reportMarkdown).toContain("## 13. References");

    const pdfQueue = context.queues.pdf.drain();
    expect(pdfQueue.length).toBe(1);
    expect(pdfQueue[0]).toMatchObject({
      reportType: "mtb",
      reportId: started.taskId,
      patientId,
      language: "en",
    });
  });

  it("renders record facts deterministically without a free-text narrative pass", async () => {
    const workerEnv = context.env as Env & {
      MTB_TWO_PASS_EXTRACTION?: string;
    };
    workerEnv.MTB_TWO_PASS_EXTRACTION = "true";

    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);
    sources.genomicsReport.extractedText =
      "KRAS p.G12D | Classification: Pathogenic | VAF: 22%";

    const started = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    const [queueMessage] = context.queues.molecularTumorBoard.drain();
    expect(queueMessage).toBeTruthy();

    const extractionJson = {
      factProvenance: [
        { fact: "KRAS p.G12D", sourceRef: "patient:genomics", locator: "L1" },
      ],
      tumorContext: {
        tumorType: "Lung adenocarcinoma",
        histology: "Adenocarcinoma",
        stageOrGrade: "Stage II",
      },
      specimen: {
        type: "Tissue biopsy",
        collectionDate: "2025-01-10",
      },
      assay: {
        platform: "FoundationOne",
      },
      biomarkers: {
        msi: "MSS",
        tmb: "6 mut/Mb",
        pdl1: "10%",
        er: null,
        pr: null,
        her2: null,
        other: ["KRAS G12D"],
      },
      alterations: {
        snvIndel: [
          {
            gene: "KRAS",
            proteinChange: "p.G12D",
            classification: "Pathogenic",
            vaf: "22%",
          },
        ],
        cnv: [],
        fusionRearrangement: [],
        signatures: [],
      },
      notReportedOrNotFound: ["HER2"],
      sourceGaps: ["No RNA fusion panel listed"],
    };

    const fetchHost = globalThis as unknown as { fetch: typeof fetch };
    const fetchSpy = vi
      .spyOn(fetchHost, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: JSON.stringify(extractionJson) }],
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            candidates: [
              {
                content: {
                  parts: [{ text: buildComprehensiveMockReport() }],
                },
              },
            ],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      );

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(
      queueMessage as MolecularTumorBoardQueueMessage,
      {
        attempts: 1,
        ack,
        retry,
      },
    );

    const execution = createExecutionContext();
    await molecularTumorBoardWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(retry).not.toHaveBeenCalled();
    expect(ack).toHaveBeenCalled();

    const [output] = await context.db
      .select({
        result: aiTaskOutputs.result,
        metadata: aiTaskOutputs.metadata,
      })
      .from(aiTaskOutputs)
      .where(eq(aiTaskOutputs.taskId, started.taskId))
      .limit(1);

    expect(output).toBeTruthy();

    const parsedResult = JSON.parse(output?.result ?? "{}") as {
      extraction?: {
        tumorContext?: {
          tumorType?: string | null;
        };
      };
    };

    const parsedMetadata = JSON.parse(output?.metadata ?? "{}") as {
      extraction?: {
        attempted?: boolean;
        succeeded?: boolean;
        summary?: {
          assayPlatform?: string | null;
          alterationCounts?: {
            snvIndel?: number;
          };
        } | null;
      };
    };

    expect(parsedResult.extraction?.tumorContext?.tumorType).toBe(
      "Lung adenocarcinoma",
    );
    expect(parsedMetadata.extraction?.attempted).toBe(true);
    expect(parsedMetadata.extraction?.succeeded).toBe(true);
    expect(parsedMetadata.extraction?.summary?.assayPlatform).toBe(
      "FoundationOne",
    );
    expect(parsedMetadata.extraction?.summary?.alterationCounts?.snvIndel).toBe(
      1,
    );

    const pdfQueue = context.queues.pdf.drain();
    expect(pdfQueue.length).toBe(1);
    expect(pdfQueue[0]).toMatchObject({
      reportType: "mtb",
      reportId: started.taskId,
      patientId,
    });
  });

  it("uses canonical sweeper path when runtime-v2 flag is on", async () => {
    (
      context.env as Env & { LLM_JOB_RUNTIME_V2_MTB?: string }
    ).LLM_JOB_RUNTIME_V2_MTB = "true";
    const nowMs = Date.now();
    const staleAt = new Date(nowMs - 8 * 60_000);
    const patientId = await seedPatient();
    const taskId = randomUUID();

    await context.db.insert(aiTasks).values({
      id: taskId,
      patientId,
      taskType: "molecular_tumor_board",
      status: "queued",
      priority: "interactive",
      attempts: 0,
      lastError: null,
      idempotencyKey: `mtb-runtime-v2-ai-${taskId}`,
      payload: JSON.stringify({
        language: "en",
        sourceDocuments: {
          pathologyDocumentId: "pathology-1",
          genomicsDocumentId: "genomics-1",
        },
      }),
      traceId: randomUUID(),
      queuedAt: staleAt,
      startedAt: null,
      completedAt: null,
      updatedAt: staleAt,
    });
    await context.db.insert(molecularTumorBoardReports).values({
      id: taskId,
      patientId,
      pathologyDocumentId: "pathology-1",
      genomicsDocumentId: "genomics-1",
      inputHash: randomUUID(),
      status: "queued",
      agent: "gemini-4-hydrogen",
      language: "en",
      promptVersion: 5,
      startedAt: null,
      completedAt: null,
      createdAt: staleAt,
      updatedAt: staleAt,
    });
    await context.db.insert(llmJobs).values({
      id: taskId,
      worker: "molecular-tumor-board",
      jobType: "molecular_tumor_board",
      patientId,
      requestedBy: patientId,
      status: "queued",
      phase: "default",
      priority: "interactive",
      attempt: 0,
      maxAttempts: 5,
      sweepAttempts: 0,
      traceId: null,
      idempotencyKey: `mtb-runtime-v2-llm-${taskId}`,
      payload: JSON.stringify({
        language: "en",
        sourceDocuments: {
          pathologyDocumentId: "pathology-1",
          genomicsDocumentId: "genomics-1",
        },
      }),
      resultRef: null,
      lastError: null,
      availableAt: staleAt,
      queuedAt: staleAt,
      claimedAt: null,
      leaseExpiresAt: null,
      completedAt: null,
      legacyTable: "ai_tasks",
      legacyJobId: taskId,
      createdAt: staleAt,
      updatedAt: staleAt,
    });

    const execution = createExecutionContext();
    await molecularTumorBoardWorker.scheduled(
      createScheduledEvent(nowMs),
      context.env,
      execution,
    );
    await execution.flush();

    const drained = context.queues.molecularTumorBoard.drain();
    expect(drained).toHaveLength(1);
    const message = assertLlmJobQueueMessage(drained[0]);
    expect(message.jobId).toBe(taskId);
    expect(message.worker).toBe("molecular-tumor-board");
  });
});
