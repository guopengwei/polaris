import { randomUUID } from "node:crypto";
import { processHisExport } from "@workers/pro-reports/his-export";
import { processHisExportJob } from "@workers/pro-reports/index";
import { processPatientEducation } from "@workers/pro-reports/patient-education";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";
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
