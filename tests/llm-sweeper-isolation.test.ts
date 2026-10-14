import { createAiOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { recoverAndSweepLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { eq } from "drizzle-orm";
import { expect, it, vi } from "vitest";
import { aiTasks, llmJobs, user } from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

it("isolates poisoned terminal intent while recovering other dispatches and expired jobs", async () => {
  const context = await createTestContext({ seed: false });
  try {
    const old = new Date(Date.now() - 20 * 60_000);
    await context.db.insert(user).values({
      id: "patient-fixture",
      name: "Fixture",
      email: "sweep@example.test",
      role: "patient",
      emailVerified: true,
      createdAt: old,
      updatedAt: old,
    });
    for (const id of ["poison-job", "expired-job", "dispatch-job"]) {
      await context.db.insert(aiTasks).values({
        id,
        patientId: "patient-fixture",
        taskType: "summary",
        status: "processing",
        queuedAt: old,
        updatedAt: old,
      });
      await context.db.insert(llmJobs).values({
        id,
        patientId: "patient-fixture",
        worker: "ai",
        jobType: "summary",
        status: id === "dispatch-job" ? "queued" : "processing",
        attempt: 1,
        traceId: id,
        terminalOutcome: id === "poison-job" ? '{"status":"completed"}' : null,
        leaseExpiresAt: old,
        dispatchPendingAt: id === "dispatch-job" ? old : null,
        availableAt: old,
        queuedAt: old,
        createdAt: old,
        updatedAt: old,
      });
    }
    const send = vi.fn();
    await recoverAndSweepLlmJobs(context.db, { send } as unknown as Queue, {
      worker: "ai",
      ownerTerminalizer: createAiOwnerTerminalizer(context.db),
    });
    expect(send).toHaveBeenCalledTimes(2);
    expect(
      await context.db.query.llmJobs.findFirst({
        where: eq(llmJobs.id, "poison-job"),
      }),
    ).toMatchObject({
      status: "processing",
      terminalOutcome: '{"status":"completed"}',
      lastError: "terminal_reconciliation_failed",
    });
    expect(
      await context.db.query.llmJobs.findFirst({
        where: eq(llmJobs.id, "expired-job"),
      }),
    ).toMatchObject({ status: "queued" });
  } finally {
    context.dispose();
  }
});
