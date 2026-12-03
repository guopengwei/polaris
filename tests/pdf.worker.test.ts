import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import pdfWorker from "@workers/pdf";
import { loadReportData } from "@workers/pdf/data-loaders";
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
import { buildAnalysisReportManifestV2 } from "~/lib/analysis-report/normalization";
import {
  deepSearchReports,
  guidelineAnalysisRuns,
  llmJobs,
  patientContextSnapshots,
  trialMatchingJobs,
  trialSearchPdfs,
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
      analysis: "Guideline analysis markdown",
      pdfKey: null,
      status: "completed",
      currentStage: "completed",
      model: "gemini-4-hydrogen",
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
      `reports/${patientId}/guideline/${runId}/presentation-v2.pdf`,
    );

    if (!updatedRun?.pdfKey) {
      throw new Error("Expected pdfKey to be stored");
    }

    const r2Object = await context.env.R2.get(updatedRun.pdfKey);
    expect(r2Object).not.toBeNull();
    expect(await r2Object?.arrayBuffer()).toBeTruthy();
  });

  it("writes a patient education PDF to R2 and persists pdf_key", async () => {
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

    expect(updatedJob?.pdfKey).toBe(
      `reports/${patientId}/patient-education/${jobId}/presentation-v2.pdf`,
    );
  });

  it("persists localized trial PDFs for separate jobs with the same context", async () => {
    const patientId = randomUUID();
    const englishJobId = randomUUID();
    const chineseJobId = randomUUID();
    await context.env.R2.put(
      "system/fonts/NotoSansCJKsc-Regular.otf",
      new Uint8Array(
        readFileSync("tests/fixtures/pdf-fonts/NotoSansCJKsc-Regular.otf"),
      ),
    );
    const now = new Date();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Localized PDF Test Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    const manifests = await Promise.all(
      (["en", "zh"] as const).map((language) =>
        buildAnalysisReportManifestV2({
          engine: "trial_matcher",
          audience: "patient",
          language,
          generatedAt: now,
          inputSnapshotIdentity: "shared-trial-context",
          assessmentStatus: "assessed",
          bottomLine: "No trial candidates were retained.",
          keyFindings: [],
          limitations: ["Trial-site verification is required."],
          sources: [
            {
              id: "patient:1",
              type: "patient",
              title: "Governed patient snapshot",
              date: null,
              freshness: "current",
            },
          ],
        }),
      ),
    );

    await context.db.insert(trialMatchingJobs).values([
      {
        id: englishJobId,
        patientId,
        requestedBy: patientId,
        contextHash: "shared-trial-context",
        language: "en",
        promptVersion: 3,
        schemaVersion: 2,
        reportManifest: JSON.stringify(manifests[0]),
        matchCount: 0,
        status: "completed",
        completedAt: now,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: chineseJobId,
        patientId,
        requestedBy: patientId,
        contextHash: "shared-trial-context",
        language: "zh",
        promptVersion: 3,
        schemaVersion: 2,
        reportManifest: JSON.stringify(manifests[1]),
        matchCount: 0,
        status: "completed",
        completedAt: now,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const workerEnv = {
      ...context.env,
      ANALYSIS_REPORT_V2_TRIAL_MATCHER: "true",
    };
    const acknowledgements = [vi.fn(), vi.fn()];
    const retries = [vi.fn(), vi.fn()];

    for (const [index, job] of [
      { id: englishJobId, language: "en" },
      { id: chineseJobId, language: "zh" },
    ].entries()) {
      const message = createReportPdfQueueMessage({
        reportType: "trial-search",
        reportId: job.id,
        patientId,
        language: job.language,
      });
      await pdfWorker.queue(
        createMessageBatch(message, {
          attempts: 1,
          ack: acknowledgements[index] as () => void,
          retry: retries[index] as () => void,
        }),
        workerEnv,
        createExecutionContext(),
      );
    }

    expect(acknowledgements[0]).toHaveBeenCalledOnce();
    expect(acknowledgements[1]).toHaveBeenCalledOnce();
    expect(retries[0]).not.toHaveBeenCalled();
    expect(retries[1]).not.toHaveBeenCalled();

    const pdfRows = await context.db.select().from(trialSearchPdfs);
    expect(pdfRows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: englishJobId }),
        expect.objectContaining({ id: chineseJobId }),
      ]),
    );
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
      model: "gemini-4-hydrogen",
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

  it("requests native dead-letter delivery if terminal D1 persistence fails on the last attempt", async () => {
    const payload = createReportPdfQueueMessage({
      reportType: "deep-search",
      reportId: randomUUID(),
      patientId: randomUUID(),
      language: "en",
    });
    const prepare = context.env.DB.prepare.bind(context.env.DB);
    const db = vi
      .spyOn(context.env.DB, "prepare")
      .mockImplementation((query) => {
        if (query.startsWith('update "deep_search_reports"'))
          throw new Error("D1 unavailable");
        return prepare(query);
      });
    const ack = vi.fn();
    const retry = vi.fn();
    try {
      await pdfWorker.queue(
        createMessageBatch(payload, { attempts: 5, ack, retry }),
        context.env,
        createExecutionContext(),
      );
      expect(
        db.mock.calls.some(([query]) =>
          query.startsWith('update "deep_search_reports"'),
        ),
      ).toBe(true);
      expect(retry).toHaveBeenCalledOnce();
      expect(ack).not.toHaveBeenCalled();
    } finally {
      db.mockRestore();
    }
  });

  it("renders grounded deep-search source links into PDF markdown", async () => {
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

    const reportManifest = await buildAnalysisReportManifestV2({
      engine: "deep_search",
      audience: "patient",
      language: "en",
      generatedAt: now,
      inputSnapshotIdentity: "deep-search-pdf-snapshot",
      assessmentStatus: "assessed",
      bottomLine: "Grounded report summary.",
      keyFindings: [
        {
          statement: "Grounded finding.",
          evidenceRefs: ["external:source-1"],
        },
      ],
      limitations: ["Discuss the evidence with the treating team."],
      sources: [
        {
          id: "patient:snapshot",
          type: "patient",
          title: "Governed patient snapshot",
          date: null,
          freshness: "current",
        },
        {
          id: "external:source-1",
          type: "external",
          title: "Direct provider source",
          date: null,
          freshness: "current",
          url: "https://example.org/direct-source",
        },
      ],
    });

    await context.db.insert(deepSearchReports).values({
      id: reportId,
      patientId,
      patientSnapshotId: null,
      userQuery: "Find options",
      promptVersion: 5,
      schemaVersion: 2,
      status: "completed",
      totalRounds: 3,
      currentRound: 3,
      biomarkerContext: null,
      fullReport: "# Direct report\n\nReport body.",
      reportManifest: JSON.stringify(reportManifest),
      pdfKey: null,
      citationCount: 1,
      model: "gemini-4-hydrogen",
      metadata: null,
      startedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    const loaded = await loadReportData(
      {
        ...context.env,
        ANALYSIS_REPORT_V2_DEEP_SEARCH: "true",
        GROUNDED_EVIDENCE_V1_DEEP_SEARCH: "true",
      },
      createReportPdfQueueMessage({
        reportType: "deep-search",
        reportId,
        patientId,
        language: "en",
      }),
    );

    expect(loaded.markdown).toContain("# Direct report\n\nReport body.");
    expect(loaded.markdown).toContain(
      "[Direct provider source](https://example.org/direct-source)",
    );
    expect(loaded.markdown).not.toContain("In plain words");
    expect(loaded.markdown).not.toContain("Clinical details");
  });
});
