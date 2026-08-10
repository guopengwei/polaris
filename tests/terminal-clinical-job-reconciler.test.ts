import { randomUUID } from "node:crypto";
import { reconcileTerminalClinicalJobs } from "@workers/shared/terminal-clinical-job-reconciler";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  aiTasks,
  deepSearchReports,
  jobPaymentRecords,
  molecularTumorBoardReports,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

describe("terminal clinical job reconciliation", () => {
  let context: Awaited<ReturnType<typeof createTestContext>> | null = null;

  beforeEach(async () => {
    context = await createTestContext();
  });

  afterEach(() => {
    context?.dispose();
    context = null;
  });

  it("enqueues the PDF before charging a completed deep-search artifact", async () => {
    const patientId = await seedPatient();
    const reportId = randomUUID();
    const now = new Date();

    await context?.db.insert(deepSearchReports).values({
      id: reportId,
      patientId,
      userQuery: "What should I discuss with my clinician?",
      status: "completed",
      totalRounds: 1,
      currentRound: 1,
      fullReport: "# Clinician-reviewed report",
      citationCount: 0,
      model: "gemini-test",
      metadata: JSON.stringify({ language: "en" }),
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await seedPayment({
      patientId,
      jobId: reportId,
      serviceType: "deep_search",
    });

    const result = await reconcileTerminalClinicalJobs(context?.env as Env);

    expect(result).toMatchObject({ scanned: 1, charged: 1, refunded: 0 });
    const payment = await context?.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.jobId, reportId),
    });
    expect(payment?.paymentStatus).toBe("charged");
    expect(context?.queues.pdf.drain()).toEqual([
      expect.objectContaining({
        reportType: "deep-search",
        reportId,
        patientId,
      }),
    ]);
  });

  it("fails closed and refunds a completed MTB task with missing artifacts", async () => {
    const patientId = await seedPatient();
    const taskId = randomUUID();
    const now = new Date();

    await context?.db.insert(aiTasks).values({
      id: taskId,
      patientId,
      taskType: "molecular_tumor_board",
      status: "completed",
      priority: "interactive",
      attempts: 1,
      lastError: null,
      idempotencyKey: randomUUID(),
      payload: "{}",
      traceId: randomUUID(),
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      updatedAt: now,
    });
    await context?.db.insert(molecularTumorBoardReports).values({
      id: taskId,
      patientId,
      pathologyDocumentId: randomUUID(),
      genomicsDocumentId: randomUUID(),
      inputHash: randomUUID(),
      status: "completed",
      agent: "gemini-test",
      language: "en",
      promptVersion: 5,
      reportMarkdown: null,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await seedPayment({
      patientId,
      jobId: taskId,
      serviceType: "molecular_tumor_board",
    });

    const result = await reconcileTerminalClinicalJobs(context?.env as Env);

    expect(result).toMatchObject({ scanned: 1, charged: 0, refunded: 1 });
    const payment = await context?.db.query.jobPaymentRecords.findFirst({
      where: eq(jobPaymentRecords.jobId, taskId),
    });
    const task = await context?.db.query.aiTasks.findFirst({
      where: eq(aiTasks.id, taskId),
    });
    const report = await context?.db.query.molecularTumorBoardReports.findFirst(
      {
        where: eq(molecularTumorBoardReports.id, taskId),
      },
    );
    expect(payment?.paymentStatus).toBe("refunded");
    expect(task?.status).toBe("failed");
    expect(task?.lastError).toBe("terminal_artifact_missing");
    expect(report?.status).toBe("failed");
    expect(context?.queues.pdf.drain()).toHaveLength(0);
  });

  async function seedPatient() {
    const patientId = randomUUID();
    const now = new Date();
    await context?.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Reconciliation Patient",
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

  async function seedPayment(input: {
    patientId: string;
    jobId: string;
    serviceType: "deep_search" | "molecular_tumor_board";
  }) {
    const now = new Date();
    await context?.db.insert(jobPaymentRecords).values({
      id: randomUUID(),
      userId: input.patientId,
      serviceType: input.serviceType,
      jobId: input.jobId,
      paymentStatus: "reserved",
      reservationTransactionId: null,
      creditsCharged: 1,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });
  }
});
