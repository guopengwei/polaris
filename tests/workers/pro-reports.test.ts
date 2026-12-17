import { randomUUID } from "node:crypto";
import { loadReportData } from "@workers/pdf/data-loaders";
import { generateAndStorePdf } from "@workers/pdf/generator";
import { processHisExport } from "@workers/pro-reports/his-export";
import proReports, { processHisExportJob } from "@workers/pro-reports/index";
import { processPatientEducation } from "@workers/pro-reports/patient-education";
import { renewLlmJobLease } from "@workers/shared/llm-jobs/runtime";
import { assertReportPdfMessage } from "@workers/shared/queues";
import { and, eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  creditTransactions,
  guidelineAnalysisRuns,
  guidelineJobs,
  jobPaymentRecords,
  llmJobs,
  patientContextSnapshots,
  reportPdfDerivatives,
  user,
} from "~/lib/database/schema";
import { EDUCATION_CONTRACT_VERSION } from "~/lib/pro-reports/artifacts";
import {
  getHisExportResult,
  getPatientEducationResult,
  getPatientEducationStatus,
  scheduleHisExportJob,
  schedulePatientEducationJob,
} from "~/lib/services/pro-reports.server";
import { resolveReportPdfRecord } from "~/lib/services/report-pdf.server";
import { createTestContext } from "../utils/test-env";

describe("processHisExport", () => {
  let context: Awaited<ReturnType<typeof createTestContext>> | null = null;

  beforeEach(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterEach(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
    context = null;
  });

  it("generates structured and narrative HIS export content", async () => {
    const result = await processHisExport({
      guidelineAnalysis: "Patient diagnosed with Stage IIIA NSCLC.",
      patientContext: {
        demographics: { dateOfBirth: "1960-01-01" },
        biomarkers: [{ name: "EGFR", value: "Positive" }],
      },
      language: "en",
      generateContent: vi.fn().mockResolvedValue(
        JSON.stringify({
          structured: {
            diagnosis: "Non-Small Cell Lung Cancer",
            staging: "Stage IIIA (T3N1M0)",
            biomarkers: [{ name: "EGFR", value: "Positive", unit: "" }],
            medications: ["Osimertinib 80mg daily"],
            treatmentPlan: "First-line targeted therapy with osimertinib",
          },
          narrative:
            "UNVERIFIED AI DRAFT — CLINICIAN REVIEW REQUIRED. This patient presents with Stage IIIA NSCLC and actionable EGFR mutation.",
        }),
      ),
    });

    expect(result.structured.diagnosis).toBe("Non-Small Cell Lung Cancer");
    expect(result.structured.staging).toContain("Stage IIIA");
    expect(result.narrative).toContain("Stage IIIA NSCLC");
  });

  it("rejects HIS export output without the clinician-review warning", async () => {
    await expect(
      processHisExport({
        guidelineAnalysis: "Source-backed diagnosis.",
        patientContext: {},
        language: "en",
        generateContent: vi.fn().mockResolvedValue(
          JSON.stringify({
            structured: {
              diagnosis: "Source-backed diagnosis",
              staging: "Not verified",
              biomarkers: [],
              medications: [],
              treatmentPlan: "Not verified",
            },
            narrative: "A draft without the required warning.",
          }),
        ),
      }),
    ).rejects.toThrow();
  });

  it("rejects cross-patient guideline mismatches", async () => {
    if (!context) throw new Error("Test context is not initialized");
    const patientA = await seedPatient(context, "Patient A");
    const patientB = await seedPatient(context, "Patient B");
    const guidelineJobId = await seedGuidelineJob(context, patientA);

    await expect(
      processHisExportJob(
        context.db,
        context.env.R2,
        context.env as Env,
        {
          id: randomUUID(),
          attempt: 1,
          traceId: randomUUID(),
        },
        {
          patientId: patientB,
          userId: randomUUID(),
          language: "en",
          guidelineJobId,
        },
      ),
    ).rejects.toThrow("CROSS_PATIENT_MISMATCH");
  });

  it("rejects analysis runs that belong to another patient", async () => {
    if (!context) throw new Error("Test context is not initialized");
    const patientA = await seedPatient(context, "Patient A");
    const patientB = await seedPatient(context, "Patient B");
    const now = new Date();
    const snapshotId = randomUUID();
    const analysisRunId = randomUUID();
    const guidelineJobId = await seedGuidelineJob(context, patientA);

    await context.db.insert(patientContextSnapshots).values({
      id: snapshotId,
      patientId: patientB,
      snapshotLevel: "patient",
      schemaVersion: 1,
      summary: "Patient B context",
      documentIds: "[]",
      documentCount: 0,
      inputHash: "patient-b-context",
      metadata: "{}",
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    await context.db.insert(guidelineAnalysisRuns).values({
      id: analysisRunId,
      patientId: patientB,
      guidelineId: "nccn-nsclc",
      audience: "patient",
      snapshotId,
      contextHash: "patient-b-context",
      language: "en",
      summary: null,
      sections: null,
      analysis: "Patient B analysis",
      pdfKey: null,
      status: "completed",
      currentStage: "completed",
      model: "test-model",
      latencyMs: 0,
      metadata: null,
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db
      .update(guidelineJobs)
      .set({ resultId: analysisRunId })
      .where(eq(guidelineJobs.id, guidelineJobId));

    await expect(
      processHisExportJob(
        context.db,
        context.env.R2,
        context.env as Env,
        { id: randomUUID(), attempt: 1, traceId: randomUUID() },
        {
          patientId: patientA,
          userId: randomUUID(),
          language: "en",
          guidelineJobId,
        },
      ),
    ).rejects.toThrow("GUIDELINE_ANALYSIS_NOT_FOUND");
  });
});

describe("processPatientEducation", () => {
  it("generates plain-language patient education content", async () => {
    const result = await processPatientEducation({
      patientContext: {
        demographics: {
          dateOfBirth: "1960-01-01",
          diagnosis: "NSCLC",
        },
        biomarkers: [{ name: "EGFR", value: "Positive" }],
      },
      language: "en",
      generateContent: vi.fn().mockResolvedValue(
        JSON.stringify({
          status: "review_required",
          sections: [
            "diagnosis",
            "plan",
            "medications",
            "sideEffects",
            "dailyLife",
            "contacts",
          ].map((id) => ({
            id,
            entries:
              id === "diagnosis"
                ? [{ sourceRef: "patient:1", quote: "NSCLC" }]
                : [],
          })),
        }),
      ),
    });

    expect(result.markdown).toContain("NSCLC");
    expect(result.status).toBe("review_required");
  });
});

async function seedPatient(
  context: Awaited<ReturnType<typeof createTestContext>> | null,
  name: string,
) {
  const patientId = randomUUID();
  const now = new Date();

  await context?.db.insert(user).values({
    id: patientId,
    name,
    email: `${patientId}@example.com`,
    emailVerified: true,
    role: "patient",
    banned: false,
    banReason: null,
    banExpires: null,
    image: null,
    createdAt: now,
    updatedAt: now,
  });

  return patientId;
}

async function seedGuidelineJob(
  context: Awaited<ReturnType<typeof createTestContext>> | null,
  patientId: string,
) {
  const guidelineJobId = randomUUID();
  const now = new Date();

  await context?.db.insert(guidelineJobs).values({
    id: guidelineJobId,
    type: "analysis",
    patientId,
    guidelineId: "nccn-nsclc",
    contextHash: "ctx-guideline",
    questionHash: null,
    language: "en",
    status: "completed",
    attempts: 1,
    maxAttempts: 5,
    lastError: null,
    resultId: null,
    payload: null,
    result: null,
    pdfKey: null,
    queuedAt: now,
    startedAt: now,
    completedAt: now,
    nextAttemptAt: null,
    createdAt: now,
    updatedAt: now,
  });

  return guidelineJobId;
}

const sdk = vi.hoisted(() => ({ generate: vi.fn() }));
vi.mock("@google/genai", async (original) => ({
  ...(await original<typeof import("@google/genai")>()),
  GoogleGenAI: class {
    models = { generateContent: sdk.generate };
  },
}));

function providerResponse(type: string, quote: string) {
  const value =
    type === "his_export"
      ? {
          structured: {
            diagnosis: quote,
            staging: "Not verified",
            biomarkers: [],
            medications: [],
            treatmentPlan: "Not verified",
          },
          narrative: `UNVERIFIED AI DRAFT — CLINICIAN REVIEW REQUIRED. ${quote}`,
        }
      : {
          status: "review_required",
          sections: [
            "diagnosis",
            "plan",
            "medications",
            "sideEffects",
            "dailyLife",
            "contacts",
          ].map((id) => ({
            id,
            entries:
              id === "diagnosis" ? [{ sourceRef: "patient:1", quote }] : [],
          })),
        };
  return {
    text: JSON.stringify(value),
    candidates: [{ finishReason: "STOP" }],
  };
}

describe("professional publication", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let patientId: string;
  let caregiver: string;
  let snapshotId: string;
  beforeEach(async () => {
    context = await createTestContext({ seed: false });
    vi.stubGlobal("__CLOUDFLARE_ENV__", context.env);
    patientId = await seedPatient(context, "Synthetic");
    caregiver = await seedPatient(context, "Professional");
    await context.db
      .update(user)
      .set({ role: "caregiver_oncologist", isProfessional: true })
      .where(eq(user.id, caregiver));
    const now = new Date();
    snapshotId = randomUUID();
    await context.db.insert(patientContextSnapshots).values({
      id: snapshotId,
      patientId,
      snapshotLevel: "full",
      inputHash: "source-hash",
      summary: "First result and second result",
      documentCount: 0,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    sdk.generate.mockReset();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    context.dispose();
  });
  function input() {
    return {
      patientId,
      userId: caregiver,
      userRole: "caregiver_oncologist",
      language: "en",
    };
  }
  async function start(type: string) {
    if (type === "patient_education")
      return schedulePatientEducationJob(context.env, input());
    const guidelineJobId = await seedGuidelineJob(context, patientId);
    const id = randomUUID();
    const now = new Date();
    await context.db.insert(guidelineAnalysisRuns).values({
      id,
      patientId,
      guidelineId: "nccn-nsclc",
      audience: "patient",
      snapshotId,
      contextHash: "source-hash",
      language: "en",
      analysis: "First result and second result",
      status: "completed",
      model: "synthetic",
      generatedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db
      .update(guidelineJobs)
      .set({ resultId: id })
      .where(eq(guidelineJobs.id, guidelineJobId));
    return scheduleHisExportJob(context.env, { ...input(), guidelineJobId });
  }
  async function run() {
    const messages = context.queues.proReports.drain();
    expect(messages).toHaveLength(1);
    const ack = vi.fn();
    const retry = vi.fn();
    await proReports.queue(
      {
        messages: [{ body: messages[0], attempts: 1, ack, retry }],
      } as unknown as MessageBatch<unknown>,
      context.env,
    );
    expect(ack).toHaveBeenCalledOnce();
    expect(retry).not.toHaveBeenCalled();
  }
  function lookup(id: string) {
    return context.db.query.llmJobs.findFirst({ where: eq(llmJobs.id, id) });
  }

  it.each(["patient_education", "his_export"])(
    "keeps winner bytes and one charge after a delayed %s PUT",
    async (type) => {
      const id = await start(type);
      sdk.generate
        .mockResolvedValueOnce(providerResponse(type, "First result"))
        .mockResolvedValueOnce(providerResponse(type, "second result"));
      const bucket = context.env.R2;
      const put = bucket.put.bind(bucket);
      let release = () => {};
      const pause = new Promise<void>((resolve) => {
        release = resolve;
      });
      let blocked = false;
      vi.spyOn(bucket, "put").mockImplementationOnce(
        async (key, content, options) => {
          blocked = true;
          await pause;
          return put(key, content, options);
        },
      );
      const first = run();
      try {
        await vi.waitFor(() => expect(blocked).toBe(true), { timeout: 3000 });
        expect(context.queues.pdf.drain()).toHaveLength(0);
        const claim = await lookup(id);
        expect(claim?.status).toBe("processing");
        await context.db
          .update(llmJobs)
          .set({ leaseExpiresAt: new Date(0) })
          .where(eq(llmJobs.id, id));
        expect(
          await renewLlmJobLease(context.db, {
            jobId: id,
            attempt: 1,
            traceId: claim?.traceId ?? "",
            leaseMs: 600000,
            requireLiveLease: true,
          }),
        ).toBe(false);
        await proReports.scheduled(
          { scheduledTime: Date.now() } as ScheduledEvent,
          context.env,
        );
        await run();
        const winner = await lookup(id);
        expect(winner).toMatchObject({ status: "completed", attempt: 2 });
        const key = winner?.resultRef ?? "";
        expect(key).toContain("/attempt-2-");
        const accepted = await (await bucket.get(key))?.text();
        expect(accepted).toContain("second result");
        expect(accepted).not.toContain("First result");
        const presentations = context.queues.pdf.drain();
        expect(presentations).toHaveLength(type === "his_export" ? 0 : 1);
        let pdfKey: string | undefined;
        let bytes: ArrayBuffer | undefined;
        if (type === "patient_education") {
          const message = assertReportPdfMessage(presentations[0]);
          expect(
            (await loadReportData(context.env, message)).markdown,
          ).toContain("second result");
          pdfKey = (await generateAndStorePdf(context.env, message)).pdfKey;
          bytes = await (await bucket.get(pdfKey))?.arrayBuffer();
          expect(bytes?.byteLength).toBeGreaterThan(100);
        } else {
          expect(
            (await getHisExportResult(key, context.env))?.structured.diagnosis,
          ).toBe("second result");
        }
        release();
        await first;
        expect((await lookup(id))?.resultRef).toBe(key);
        expect(await (await bucket.get(key))?.text()).toBe(accepted);
        expect(context.queues.pdf.drain()).toHaveLength(0);
        if (pdfKey) {
          expect(await (await bucket.get(pdfKey))?.arrayBuffer()).toEqual(
            bytes,
          );
          expect(
            (
              await resolveReportPdfRecord({
                reportType: "patient-education",
                reportId: id,
              })
            )?.state,
          ).toBe("ready");
          expect(await getPatientEducationResult(key)).toBe(accepted);
        }
        const objects = await bucket.list({
          prefix: `reports/${patientId}/professional-source/`,
        });
        expect(objects.objects).toHaveLength(2);
        const loser = objects.objects.find((o) => o.key !== key)?.key;
        expect(loser).toContain("/attempt-1-");
        expect(await getPatientEducationResult(loser)).toBeNull();
        const registered = await context.db.select().from(reportPdfDerivatives);
        expect(registered.map((r) => r.artifactKey)).toEqual(
          expect.arrayContaining([loser, key]),
        );
        expect(
          await context.db
            .select()
            .from(jobPaymentRecords)
            .where(eq(jobPaymentRecords.jobId, id)),
        ).toMatchObject([{ paymentStatus: "charged" }]);
        expect(
          await context.db
            .select()
            .from(creditTransactions)
            .where(
              and(
                eq(creditTransactions.jobId, id),
                eq(creditTransactions.type, "usage"),
              ),
            ),
        ).toHaveLength(1);
      } finally {
        release();
        await first;
      }
    },
  );

  it("leaves an expired, unreclaimed intent unpublished until a valid lease wins", async () => {
    const id = await start("patient_education");
    sdk.generate.mockImplementationOnce(async () => {
      await context.db
        .update(llmJobs)
        .set({ leaseExpiresAt: new Date(0) })
        .where(eq(llmJobs.id, id));
      return providerResponse("patient_education", "First result");
    });
    await run();
    expect(await lookup(id)).toMatchObject({
      status: "processing",
      terminalOutcome: null,
      resultRef: null,
    });
    expect(context.queues.pdf.drain()).toHaveLength(0);
    expect(
      await context.db
        .select()
        .from(creditTransactions)
        .where(
          and(
            eq(creditTransactions.jobId, id),
            eq(creditTransactions.type, "usage"),
          ),
        ),
    ).toHaveLength(0);
  });

  it.each(["legacy", "missing", "altered", "language", "incomplete"])(
    "requires an explicit new request for %s education on the same snapshot",
    async (condition) => {
      const startEducation = () => start("patient_education");
      const id = await startEducation();
      sdk.generate.mockResolvedValueOnce(
        providerResponse("patient_education", "First result"),
      );
      await run();
      const job = await lookup(id);
      if (!job?.resultRef) throw new Error("Expected generated source");
      expect(job).toMatchObject({
        promptVersion: EDUCATION_CONTRACT_VERSION,
        schemaVersion: EDUCATION_CONTRACT_VERSION,
      });
      expect(await startEducation()).toBe(id);
      expect(await getPatientEducationResult(job.resultRef)).toContain(
        "First result",
      );
      const pdfMessage = assertReportPdfMessage(context.queues.pdf.drain()[0]);
      const bucket = context.env.R2;
      const source = await bucket.get(job.resultRef);
      if (!source) throw new Error("Expected R2 source");
      const content = await source.text();
      if (condition === "missing") await bucket.delete(job.resultRef);
      else if (condition === "legacy")
        await context.db
          .update(llmJobs)
          .set({ promptVersion: 1, schemaVersion: 1 })
          .where(eq(llmJobs.id, id));
      else
        await bucket.put(
          job.resultRef,
          condition === "altered" ? "Changed" : content,
          {
            customMetadata: {
              ...source.customMetadata,
              ...(condition === "language" ? { language: "es" } : {}),
              ...(condition === "incomplete"
                ? { completion: "MAX_TOKENS" }
                : {}),
            },
          },
        );
      expect(await getPatientEducationStatus(patientId)).toMatchObject({
        resultRef: null,
        artifact: null,
        pdfKey: null,
      });
      expect(await getPatientEducationResult(job.resultRef)).toBeNull();
      expect(
        await resolveReportPdfRecord({
          reportType: "patient-education",
          reportId: id,
        }),
      ).toBeNull();
      await expect(
        loadReportData(context.env, pdfMessage),
      ).rejects.toMatchObject({ retryable: false });
      expect(context.queues.proReports.drain()).toHaveLength(0);
      const replacement = await startEducation();
      expect(replacement).not.toBe(id);
      expect(await startEducation()).toBe(replacement);
      expect(context.queues.proReports.drain()).toHaveLength(1);
    },
  );
});
