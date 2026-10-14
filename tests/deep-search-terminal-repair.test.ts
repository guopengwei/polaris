import { createDeepSearchOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { sweepStuckLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { eq } from "drizzle-orm";
import { expect, it, vi } from "vitest";
import {
  deepSearchReports,
  llmJobs,
  llmTerminalRepairs,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

it("audits an explicit invalid-intent repair and retains the terminal fence", async () => {
  const context = await createTestContext({ seed: false });
  try {
    const old = new Date(Date.now() - 60 * 60_000);
    await context.db.insert(user).values({
      id: "patient-fixture",
      name: "Fixture",
      email: "repair@example.test",
      role: "patient",
      emailVerified: true,
      createdAt: old,
      updatedAt: old,
    });
    await context.db.insert(deepSearchReports).values({
      id: "report-fixture",
      patientId: "patient-fixture",
      userQuery: "Evidence",
      status: "processing",
      createdAt: old,
      updatedAt: old,
    });
    await context.db.insert(llmJobs).values({
      id: "report-fixture",
      patientId: "patient-fixture",
      worker: "deep-search",
      jobType: "deep-search",
      status: "processing",
      attempt: 2,
      traceId: "old-trace",
      terminalOutcome: '{"status":"completed"}',
      leaseExpiresAt: old,
      availableAt: old,
      queuedAt: old,
      createdAt: old,
      updatedAt: old,
    });
    await context.db
      .update(llmJobs)
      .set({ terminalOutcome: null, status: "queued" })
      .where(eq(llmJobs.id, "report-fixture"));
    expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
      status: "processing",
      terminalOutcome: '{"status":"completed"}',
    });
    await expect(
      context.db.insert(llmTerminalRepairs).values({
        jobId: "report-fixture",
        previousOutcome: '{"status":"completed"}',
        previousAttempt: 1,
        previousTraceId: "old-trace",
        reason: "Reviewed invalid completion",
        createdAt: new Date(),
      }),
    ).rejects.toThrow();
    await context.db.insert(llmTerminalRepairs).values({
      jobId: "report-fixture",
      previousOutcome: '{"status":"completed"}',
      previousAttempt: 2,
      previousTraceId: "old-trace",
      reason: "Reviewed incomplete owner from W1",
      createdAt: new Date(),
    });
    await sweepStuckLlmJobs(context.db, { send: vi.fn() } as unknown as Queue, {
      worker: "deep-search",
      ownerTerminalizer: createDeepSearchOwnerTerminalizer(context.db),
      nowMs: Date.now() + 20 * 60_000,
    });
    expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
      status: "failed",
      attempt: 2,
    });
    expect(await context.db.query.deepSearchReports.findFirst()).toMatchObject({
      status: "failed",
    });
    expect(await context.db.query.llmTerminalRepairs.findFirst()).toMatchObject(
      {
        previousOutcome: '{"status":"completed"}',
        previousAttempt: 2,
        previousTraceId: "old-trace",
      },
    );
  } finally {
    context.dispose();
  }
});
