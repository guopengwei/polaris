import { randomUUID } from "node:crypto";
import { processHisExport } from "@workers/pro-reports/his-export";
import { processHisExportJob } from "@workers/pro-reports/index";
import { processPatientEducation } from "@workers/pro-reports/patient-education";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { guidelineJobs, user } from "~/lib/database/schema";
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
            "This patient presents with Stage IIIA NSCLC and actionable EGFR mutation.",
        }),
      ),
    });

    expect(result.structured.diagnosis).toBe("Non-Small Cell Lung Cancer");
    expect(result.structured.staging).toContain("Stage IIIA");
    expect(result.narrative).toContain("Stage IIIA NSCLC");
  });

  it("rejects queued HIS export jobs before reading patient data", async () => {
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
    ).rejects.toThrow("HIS_EXPORT_REQUIRES_CLINICIAN_RELEASE_GATE");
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
      generateContent: vi
        .fn()
        .mockResolvedValue(
          "# Understanding Your Diagnosis\n\nYou have been diagnosed with NSCLC.",
        ),
    });

    expect(result.markdown).toContain("Understanding Your Diagnosis");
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
