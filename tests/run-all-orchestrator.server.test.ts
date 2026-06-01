import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { runAllChildJobs, runAllRuns, user } from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

describe("run-all orchestrator", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  afterAll(() => {
    context?.dispose();
  });

  beforeEach(async () => {
    await context.db.delete(runAllChildJobs).run();
    await context.db.delete(runAllRuns).run();
    await context.db.delete(user).run();
  });

  it("persists a run-all parent and child row", async () => {
    const now = new Date();
    const patientId = randomUUID();
    const runId = randomUUID();
    const childId = randomUUID();
    const jobId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Run All Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(runAllRuns).values({
      id: runId,
      patientId,
      requestedBy: patientId,
      billingUserId: patientId,
      audience: "caregiver",
      language: "en",
      status: "planning",
      traceId: "trace-1",
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(runAllChildJobs).values({
      id: childId,
      runId,
      tool: "guidelineRecommendation",
      serviceType: "guideline_recommendation",
      jobId,
      status: "planned",
      requiresPayment: true,
      creditsRequired: 9,
      dispatchAttempts: 0,
      maxDispatchAttempts: 5,
      createdAt: now,
      updatedAt: now,
    });

    const run = await context.db.query.runAllRuns.findFirst({
      where: (table, { eq }) => eq(table.id, runId),
    });
    const child = await context.db.query.runAllChildJobs.findFirst({
      where: (table, { eq }) => eq(table.id, childId),
    });

    expect(run?.status).toBe("planning");
    expect(child?.jobId).toBe(jobId);
  });

  it("rejects duplicate active run-all rows for one patient", async () => {
    const now = new Date();
    const patientId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Run All Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(runAllRuns).values({
      id: randomUUID(),
      patientId,
      requestedBy: patientId,
      billingUserId: patientId,
      audience: "caregiver",
      language: "en",
      status: "planning",
      createdAt: now,
      updatedAt: now,
    });

    let duplicateError: unknown;
    try {
      await context.db
        .insert(runAllRuns)
        .values({
          id: randomUUID(),
          patientId,
          requestedBy: patientId,
          billingUserId: patientId,
          audience: "caregiver",
          language: "en",
          status: "processing",
          createdAt: now,
          updatedAt: now,
        })
        .run();
    } catch (error) {
      duplicateError = error;
    }

    expect(duplicateError).toBeInstanceOf(Error);
    expect(String((duplicateError as { cause?: unknown }).cause)).toMatch(
      /UNIQUE constraint failed/i,
    );
  });
});
