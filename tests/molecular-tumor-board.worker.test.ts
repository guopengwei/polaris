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
import { CLINICAL_REPORT_REQUIRES_REVIEW_MESSAGE } from "~/lib/clinical/report-release-safety";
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
import { MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_MESSAGE } from "~/lib/services/molecular-tumor-board-release";
import { createTestContext } from "./utils/test-env";

type WorkerModule =
  typeof import("~/lib/services/molecular-tumor-board.server");

function parseLlmUsageDimensions(
  value: string | ArrayBuffer | null | undefined,
): {
  provider?: string;
  feature?: string;
  status?: string;
} {
  if (typeof value !== "string") {
    throw new Error("Expected serialized LLM usage dimensions");
  }
  return JSON.parse(value) as {
    provider?: string;
    feature?: string;
    status?: string;
  };
}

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
    workerEnv.MTB_TWO_PASS_EXTRACTION = "false";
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

  async function seedClinician(now = new Date()) {
    const clinicianId = randomUUID();
    await context.db.insert(user).values({
      id: clinicianId,
      email: `${clinicianId}@example.com`,
      name: "Verifying Oncologist",
      emailVerified: true,
      image: null,
      role: "caregiver_oncologist",
      isProfessional: true,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    return clinicianId;
  }

  function verifiedInsightMetadata() {
    return JSON.stringify({
      clinicalVerification: {
        status: "clinician_verified",
        scope: "source_fact_by_fact",
        version: 1,
      },
    });
  }

  async function seedDocuments(patientId: string) {
    const now = new Date();
    const clinicianId = await seedClinician(now);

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
      insightMetadata: verifiedInsightMetadata(),
      reviewedAt: now,
      reviewedBy: clinicianId,
      extractedText:
        "Diagnosis: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nPathology findings: Stage II adenocarcinoma.",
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
      insightMetadata: verifiedInsightMetadata(),
      reviewedAt: now,
      reviewedBy: clinicianId,
      extractedText:
        "Tumor type: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nGenomics findings: KRAS mutation detected.",
      createdAt: now,
      updatedAt: now,
    });

    return {
      pathologyReport: {
        documentId: pathologyId,
        title: "Pathology Report",
        documentType: "Pathology",
        uploadedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        extractedText:
          "Diagnosis: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nPathology findings: Stage II adenocarcinoma.",
      },
      genomicsReport: {
        documentId: genomicsId,
        title: "Genomics Report",
        documentType: "Genomics",
        uploadedAt: now.toISOString(),
        updatedAt: now.toISOString(),
        extractedText:
          "Tumor type: Lung adenocarcinoma.\nSpecimen: Lung biopsy ABC-123.\nGenomics findings: KRAS mutation detected.",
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
    const now = input.updatedAt;
    const clinicianId = await seedClinician(now);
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
      insightMetadata: verifiedInsightMetadata(),
      reviewedAt: now,
      reviewedBy: clinicianId,
      markdown: input.markdown,
      extractedText: input.markdown,
      createdAt,
      updatedAt: input.updatedAt,
    });
    return jobId;
  }

  it("fails and refunds a legacy queued task before R2 or model access when release is unapproved", async () => {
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
    expect(["free_trial", "reserved"]).toContain(paymentBefore?.paymentStatus);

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
    const report = await context.db.query.molecularTumorBoardReports.findFirst({
      where: eq(molecularTumorBoardReports.id, started.taskId),
    });
    const paymentAfter = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.jobId, started.taskId),
    });

    expect(task).toMatchObject({
      status: "failed",
      lastError: MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_MESSAGE,
    });
    expect(report).toMatchObject({
      status: "failed",
      lastError: MOLECULAR_TUMOR_BOARD_RELEASE_NOT_APPROVED_MESSAGE,
    });
    expect(paymentAfter?.paymentStatus).toBe("refunded");
  });

  it("retries and clears startedAt/status on Gemini 429", async () => {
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

    expect(retry).toHaveBeenCalledWith({ delaySeconds: 60 });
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

    const usagePoints = context.metrics
      .drain()
      .filter(
        (point) => point.indexes?.[0] === "molecular-tumor-board:llm.usage",
      );
    expect(usagePoints).toHaveLength(1);
    const usagePoint = usagePoints[0];
    expect(usagePoint?.blobs?.slice(0, 3)).toEqual(["", "", ""]);
    expect(usagePoint?.blobs?.[5]).toBe("failed");
    expect(parseLlmUsageDimensions(usagePoint?.blobs?.[3])).toMatchObject({
      provider: "google",
      feature: "molecular-tumor-board-report",
      status: "failed",
    });
    expect(JSON.stringify(usagePoint)).not.toContain("Over quota");
    expect(JSON.stringify(usagePoint)).not.toContain(patientId);
  });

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

  it("fails and refunds before releasing an unsafe final report", async () => {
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
    const unsafeReport = buildComprehensiveMockReport().replace(
      "## 11. Suggested Next Steps + Questions for Your Care Team",
      [
        "## 11. Suggested Next Steps + Questions for Your Care Team",
        "- Increase pembrolizumab to 200 mg now.",
      ].join("\n"),
    );
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          candidates: [{ content: { parts: [{ text: unsafeReport }] } }],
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

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
    const task = await context.db.query.aiTasks.findFirst({
      where: eq(aiTasks.id, started.taskId),
    });
    const report = await context.db.query.molecularTumorBoardReports.findFirst({
      where: eq(molecularTumorBoardReports.id, started.taskId),
    });
    const payment = await context.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.jobId, started.taskId),
    });
    expect(task).toMatchObject({
      status: "failed",
      lastError: CLINICAL_REPORT_REQUIRES_REVIEW_MESSAGE,
    });
    expect(report).toMatchObject({
      status: "failed",
      lastError: CLINICAL_REPORT_REQUIRES_REVIEW_MESSAGE,
      reportMarkdown: null,
    });
    expect(payment?.paymentStatus).toBe("refunded");
    expect(
      await context.db
        .select()
        .from(aiTaskOutputs)
        .where(eq(aiTaskOutputs.taskId, started.taskId)),
    ).toEqual([]);
    expect(context.queues.pdf.drain()).toEqual([]);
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
    expect(requestBody).toContain("## 1. 通俗结论");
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

  it("fails closed before model access when a newer source job appears", async () => {
    const patientId = await seedPatient();
    const sources = await seedDocuments(patientId);

    const started = await startMolecularTumorBoardTask(context.env, {
      patientId,
      userRole: "patient",
      sources,
      language: "en",
    });

    await insertInsight({
      patientId,
      documentId: sources.pathologyReport.documentId,
      markdown: "POST-ENQUEUE PATHOLOGY TEXT",
      updatedAt: new Date(Date.now() + 40_000),
      jobId: "mtb-post-enqueue-pathology",
    });

    const [queueMessage] = context.queues.molecularTumorBoard.drain();
    expect(queueMessage).toBeTruthy();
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

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(retry).not.toHaveBeenCalled();
    expect(ack).toHaveBeenCalledTimes(1);

    const [report] = await context.db
      .select()
      .from(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.id, started.taskId))
      .limit(1);
    expect(report?.status).toBe("failed");
    expect(report?.reportMarkdown).toBeNull();
    expect(context.queues.pdf.drain()).toEqual([]);
  });

  it("completes successfully after a retry", async () => {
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
    vi.spyOn(fetchHost, "fetch")
      .mockResolvedValueOnce(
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
      )
      .mockResolvedValueOnce(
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

    expect(firstRetry).toHaveBeenCalledWith({ delaySeconds: 60 });
    expect(firstAck).not.toHaveBeenCalled();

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
    await molecularTumorBoardWorker.queue(secondBatch, context.env, execution2);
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
  });

  it("ignores stale completion from an attempt reclaimed by the sweeper", async () => {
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
  });

  it("ignores stale permanent failure from an attempt reclaimed by the sweeper", async () => {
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
  });

  it("regenerates once when initial report fails quality checks", async () => {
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

    expect(fetchSpy).toHaveBeenCalledTimes(2);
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

  it("never completes or releases a report that remains below quality", async () => {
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

    const invalidResponse = () =>
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: "## 1. Patient-Friendly Bottom Line\nStill invalid.",
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );

    const fetchHost = globalThis as unknown as { fetch: typeof fetch };
    const fetchSpy = vi
      .spyOn(fetchHost, "fetch")
      .mockResolvedValueOnce(invalidResponse())
      .mockResolvedValueOnce(invalidResponse());

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(
      queueMessage as MolecularTumorBoardQueueMessage,
      { attempts: 1, ack, retry },
    );

    const execution = createExecutionContext();
    await molecularTumorBoardWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(retry).not.toHaveBeenCalled();
    expect(ack).toHaveBeenCalledTimes(1);

    const task = await context.db.query.aiTasks.findFirst({
      where: eq(aiTasks.id, started.taskId),
    });
    const report = await context.db.query.molecularTumorBoardReports.findFirst({
      where: eq(molecularTumorBoardReports.id, started.taskId),
    });
    const outputs = await context.db
      .select()
      .from(aiTaskOutputs)
      .where(eq(aiTaskOutputs.taskId, started.taskId));

    expect(task?.status).toBe("failed");
    expect(report).toMatchObject({
      status: "failed",
      reportMarkdown: null,
    });
    expect(outputs).toEqual([]);
    expect(context.queues.pdf.drain()).toEqual([]);
  });

  it("runs extraction + narrative passes when two-pass mode is enabled", async () => {
    const workerEnv = context.env as Env & {
      MTB_TWO_PASS_EXTRACTION?: string;
    };
    workerEnv.MTB_TWO_PASS_EXTRACTION = "true";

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

    const extractionJson = {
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

    expect(fetchSpy).toHaveBeenCalledTimes(2);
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

    const usagePoints = context.metrics
      .drain()
      .filter(
        (point) => point.indexes?.[0] === "molecular-tumor-board:llm.usage",
      );
    expect(usagePoints).toHaveLength(2);
    expect(
      usagePoints.map(
        (point) => parseLlmUsageDimensions(point.blobs?.[3]).feature,
      ),
    ).toEqual([
      "molecular-tumor-board-extraction",
      "molecular-tumor-board-report",
    ]);
    for (const usagePoint of usagePoints) {
      expect(usagePoint.blobs?.slice(0, 3)).toEqual(["", "", ""]);
      expect(usagePoint.blobs?.[5]).toBe("succeeded");
      expect(JSON.stringify(usagePoint)).not.toContain(patientId);
      expect(JSON.stringify(usagePoint)).not.toContain(
        "KRAS mutation detected",
      );
    }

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
      agent: "gemini-3.6-flash",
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
