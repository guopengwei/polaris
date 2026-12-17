import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { llmJobs, user } from "~/lib/database/schema";
import { EDUCATION_CONTRACT_VERSION } from "~/lib/pro-reports/artifacts";
import { buildPdfPresentationKey } from "~/lib/report-pdf/presentation";
import {
  getAnalysisReportDistributionBlock,
  resolveReportPdfRecord,
} from "~/lib/services/report-pdf.server";
import { educationFixture } from "./utils/education-fixtures";
import { createTestContext } from "./utils/test-env";

describe("report-pdf.server patient education", () => {
  let context: Awaited<ReturnType<typeof createTestContext>> | null = null;

  beforeEach(async () => {
    context = await createTestContext({ seed: false });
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

  it("resolves patient education PDFs from llm jobs", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const now = new Date();
    if (!context) throw new Error("Missing fixture");
    const education = await educationFixture(context.env.R2, patientId, jobId);
    const pdfKey = buildPdfPresentationKey({
      patientId,
      reportId: jobId,
      reportType: "patient-education",
    });
    await context.env.R2.put(pdfKey, "Synthetic PDF", {
      customMetadata: {
        educationSourceRef: education.resultRef,
        educationContractVersion: String(EDUCATION_CONTRACT_VERSION),
      },
    });

    await context?.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Patient Education PDF",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context?.db.insert(llmJobs).values({
      id: jobId,
      worker: "pro-reports",
      jobType: "patient_education",
      patientId,
      requestedBy: null,
      status: "completed",
      phase: "default",
      priority: "interactive",

      maxAttempts: 5,
      sweepAttempts: 0,
      traceId: randomUUID(),
      idempotencyKey: `patient_education:${patientId}`,
      ...education,
      pdfKey,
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

    const record = await resolveReportPdfRecord({
      reportType: "patient-education",
      reportId: jobId,
    });

    expect(record).toMatchObject({
      reportType: "patient-education",
      reportId: jobId,
      patientId,
      pdfKey,
      state: "ready",
      fileName: `patient-education-${jobId}.pdf`,
      promptVersion: EDUCATION_CONTRACT_VERSION,
      schemaVersion: EDUCATION_CONTRACT_VERSION,
    });
    await context.env.R2.put(pdfKey, "Legacy PDF");
    expect(
      await resolveReportPdfRecord({
        reportType: "patient-education",
        reportId: jobId,
      }),
    ).toMatchObject({ state: "failed", pdfKey: "failed" });
    await context.env.R2.delete(education.resultRef);
    expect(
      await resolveReportPdfRecord({
        reportType: "patient-education",
        reportId: jobId,
      }),
    ).toBeNull();
  });

  it("does not report unfinished patient education analysis as PDF generation", async () => {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const now = new Date();

    await context?.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Patient Education Processing PDF",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context?.db.insert(llmJobs).values({
      id: jobId,
      worker: "pro-reports",
      jobType: "patient_education",
      patientId,
      requestedBy: null,
      status: "processing",
      phase: "generation",
      priority: "interactive",
      attempt: 1,
      maxAttempts: 5,
      sweepAttempts: 0,
      traceId: randomUUID(),
      idempotencyKey: `patient_education:${patientId}`,
      payload: null,
      resultRef: null,
      pdfKey: null,
      lastError: null,
      availableAt: now,
      queuedAt: now,
      claimedAt: now,
      leaseExpiresAt: null,
      completedAt: null,
      legacyTable: null,
      legacyJobId: null,
      createdAt: now,
      updatedAt: now,
    });

    const record = await resolveReportPdfRecord({
      reportType: "patient-education",
      reportId: jobId,
    });

    expect(record).toMatchObject({
      reportType: "patient-education",
      reportId: jobId,
      patientId,
      pdfKey: null,
      state: "not_requested",
    });
  });
});

describe("deep-search PDF distribution", () => {
  it("does not require an analysis workspace manifest", () => {
    expect(
      getAnalysisReportDistributionBlock(
        {
          reportType: "deep-search",
          reportId: "report-1",
          patientId: "patient-1",
          pdfKey: null,
          state: "not_requested",
          fileName: "deep-search-report-1.pdf",
          updatedAt: null,
          analysisEngine: "deep_search",
          compatibility: "current",
          promptVersion: 2,
          schemaVersion: 2,
          upgradeEligible: false,
          manifestValid: false,
        },
        { ANALYSIS_REPORT_V2_DEEP_SEARCH: "true" },
      ),
    ).toBeNull();
  });
});
