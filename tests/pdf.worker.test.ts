import { randomUUID } from "node:crypto";
import pdfWorker from "@workers/pdf";
import {
  createReportPdfQueueMessage,
  type ReportPdfQueueMessage,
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
import {
  deepSearchReports,
  guidelineAnalysisRuns,
  llmJobs,
  molecularTumorBoardReports,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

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
  body: ReportPdfQueueMessage,
  options: { attempts: number; ack: () => void; retry: () => void },
): MessageBatch<ReportPdfQueueMessage> {
  return {
    queue: "polaris-report-pdf",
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
  } as MessageBatch<ReportPdfQueueMessage>;
}

function createValidGuidelineAnalysis() {
  return {
    diagnosis: {
      oneLineSummary: "Stage II adenocarcinoma.",
      tnmStaging: null,
      molecularProfile: [],
      criticalDataGaps: [],
    },
    treatmentStrategy: {
      decisionTree: [],
      visualTimeline: [],
      clinicalTrialKeywords: [],
    },
    toxicityManagement: {
      sideEffectMatrix: [],
      prehabilitationPlan: [],
    },
    holisticCare: {
      nutritionalStrategy: {
        dietaryApproach: "Maintain a balanced diet with the care team.",
        specificRecommendations: [],
        supplementInteractions: [],
      },
      psychosocial: {
        heritableRiskAnalysis: "No heritable conclusion from current records.",
        familialPattern: "likely_sporadic",
        caregiverGuidance: "Prepare questions for the treating team.",
      },
    },
    questionsForDoctor: [],
    overallAssessment: "compliant",
    complianceScore: 90,
    executiveSummary: "The available record supports an assessment.",
  };
}

describe("pdf worker", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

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
    await context.db.delete(llmJobs).run();
    await context.db.delete(guidelineAnalysisRuns).run();
    await context.db.delete(molecularTumorBoardReports).run();
    await context.db.delete(deepSearchReports).run();
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(user).run();
    context.metrics.drain();
  });

  it("writes a guideline PDF to R2 and persists pdf_key", async () => {
    const patientId = randomUUID();
    const runId = randomUUID();
    const snapshotId = randomUUID();
    const now = new Date();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "PDF Test Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(patientContextSnapshots).values({
      id: snapshotId,
      patientId,
      snapshotLevel: "patient",
      inputHash: "ctx-guideline",
      summary: "Patient summary",
      documentIds: JSON.stringify([]),
      documentCount: 0,
      metadata: null,
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });

    await context.db.insert(guidelineAnalysisRuns).values({
      id: runId,
      patientId,
      guidelineId: "nccn_nsclc_v1",
      snapshotId,
      contextHash: "ctx-guideline",
      language: "en",
      summary: "Guideline summary",
      sections: null,
      analysis: JSON.stringify(createValidGuidelineAnalysis()),
      pdfKey: null,
      status: "completed",
      currentStage: "completed",
      model: "gemini-3.6-flash",
      latencyMs: 1234,
      metadata: null,
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const message = createReportPdfQueueMessage({
      reportType: "guideline",
      reportId: runId,
      patientId,
      language: "en",
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await pdfWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();

    const [updatedRun] = await context.db
      .select()
      .from(guidelineAnalysisRuns)
      .where(eq(guidelineAnalysisRuns.id, runId));

    expect(updatedRun?.pdfKey).toBe(
      `reports/${patientId}/guideline/${runId}.pdf`,
    );

    if (!updatedRun?.pdfKey) {
      throw new Error("Expected pdfKey to be stored");
    }

    const r2Object = await context.env.R2.get(updatedRun.pdfKey);
    expect(r2Object).not.toBeNull();
    expect(await r2Object?.arrayBuffer()).toBeTruthy();
  });

  it("blocks legacy patient education artifacts from PDF release", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const now = new Date();
    const resultRef = `pro-reports/patient-education/${jobId}.md`;

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "PDF Test Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.env.R2.put(
      resultRef,
      "# Understanding Your Diagnosis\n\nThis is a plain-language summary.",
    );

    await context.db.insert(llmJobs).values({
      id: jobId,
      worker: "pro-reports",
      jobType: "patient_education",
      patientId,
      requestedBy: null,
      status: "completed",
      phase: "default",
      priority: "interactive",
      attempt: 1,
      maxAttempts: 5,
      sweepAttempts: 0,
      traceId: randomUUID(),
      idempotencyKey: `patient_education:${patientId}`,
      payload: JSON.stringify({
        patientId,
        userId: randomUUID(),
        language: "en",
      }),
      resultRef,
      pdfKey: null,
      lastError: null,
      availableAt: now,
      queuedAt: now,
      claimedAt: now,
      leaseExpiresAt: null,
      completedAt: now,
      legacyTable: null,
      legacyJobId: null,
      createdAt: now,
      updatedAt: now,
    });

    const message = createReportPdfQueueMessage({
      reportType: "patient-education",
      reportId: jobId,
      patientId,
      language: "en",
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await pdfWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();

    const [updatedJob] = await context.db
      .select()
      .from(llmJobs)
      .where(eq(llmJobs.id, jobId));

    expect(updatedJob?.pdfKey).toBe("failed");
    expect(
      await context.env.R2.get(
        `reports/${patientId}/patient-education/${jobId}.pdf`,
      ),
    ).toBeNull();
  });

  it("marks deep-search report as failed when report body is missing", async () => {
    const patientId = randomUUID();
    const reportId = randomUUID();
    const now = new Date();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "PDF Test Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(deepSearchReports).values({
      id: reportId,
      patientId,
      patientSnapshotId: null,
      userQuery: "Find options",
      status: "completed",
      totalRounds: 1,
      currentRound: 1,
      biomarkerContext: null,
      fullReport: null,
      pdfKey: null,
      citationCount: 0,
      model: "gemini-3.6-flash",
      metadata: null,
      startedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const message = createReportPdfQueueMessage({
      reportType: "deep-search",
      reportId,
      patientId,
      language: "en",
    });

    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await pdfWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();

    const [updatedReport] = await context.db
      .select()
      .from(deepSearchReports)
      .where(eq(deepSearchReports.id, reportId));

    expect(updatedReport?.pdfKey).toBe("failed");
  });

  it("refuses to render a legacy deep-search report with a treatment directive", async () => {
    const patientId = randomUUID();
    const reportId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "PDF Test Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(deepSearchReports).values({
      id: reportId,
      patientId,
      patientSnapshotId: null,
      userQuery: "Find options",
      status: "completed",
      totalRounds: 1,
      currentRound: 1,
      biomarkerContext: null,
      fullReport: "## Recommendations\n- Stop the medicine today.",
      pdfKey: null,
      citationCount: 0,
      model: "test-model",
      metadata: null,
      startedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const message = createReportPdfQueueMessage({
      reportType: "deep-search",
      reportId,
      patientId,
      language: "en",
    });
    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await pdfWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
    const [updatedReport] = await context.db
      .select()
      .from(deepSearchReports)
      .where(eq(deepSearchReports.id, reportId));
    expect(updatedReport?.pdfKey).toBe("failed");
    expect(
      await context.env.R2.get(
        `reports/${patientId}/deep-search/${reportId}.pdf`,
      ),
    ).toBeNull();
  });

  it("refuses to render a legacy MTB report with a dose directive", async () => {
    const patientId = randomUUID();
    const reportId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "PDF Test Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(molecularTumorBoardReports).values({
      id: reportId,
      patientId,
      pathologyDocumentId: "pathology-1",
      genomicsDocumentId: "genomics-1",
      inputHash: "unsafe-mtb-report",
      status: "completed",
      agent: "test-agent",
      language: "en",
      promptVersion: 5,
      reportMarkdown:
        "## Suggested Next Steps\n- Increase pembrolizumab to 200 mg now.",
      pdfKey: null,
      lastError: null,
      metadata: null,
      startedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const message = createReportPdfQueueMessage({
      reportType: "mtb",
      reportId,
      patientId,
      language: "en",
    });
    const ack = vi.fn();
    const retry = vi.fn();
    const batch = createMessageBatch(message, { attempts: 1, ack, retry });
    const execution = createExecutionContext();

    await pdfWorker.queue(batch, context.env, execution);
    await execution.flush();

    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
    const [updatedReport] = await context.db
      .select()
      .from(molecularTumorBoardReports)
      .where(eq(molecularTumorBoardReports.id, reportId));
    expect(updatedReport?.pdfKey).toBe("failed");
    expect(
      await context.env.R2.get(`reports/${patientId}/mtb/${reportId}.pdf`),
    ).toBeNull();
  });
});
