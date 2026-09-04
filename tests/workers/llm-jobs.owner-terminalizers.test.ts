import { randomUUID } from "node:crypto";
import {
  ANALYSIS_OWNER_DEFINITIONS,
  createAnalysisOwnerTerminalizer,
} from "@workers/shared/llm-jobs/owner-terminalizers";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { guidelineJobs, llmJobs, user } from "~/lib/database/schema";
import { createTestContext } from "../utils/test-env";

describe("LLM job owner terminalizers", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  afterAll(() => context.dispose());

  async function seedSecondOpinionOwner(status: "queued" | "completed") {
    const patientId = randomUUID();
    const jobId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Owner terminalizer patient",
      emailVerified: true,
      role: "patient",
      banned: false,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(guidelineJobs).values({
      id: jobId,
      type: "second-opinion",
      patientId,
      guidelineId: "Breast Cancer",
      contextHash: "snapshot-hash",
      questionHash: "default",
      language: "en",
      status,
      attempts: status === "completed" ? 1 : 0,
      maxAttempts: 3,
      queuedAt: now,
      completedAt: status === "completed" ? now : null,
      createdAt: now,
      updatedAt: now,
    });
    await createLlmJob(context.db, {
      id: jobId,
      worker: "second-opinion",
      jobType: "second-opinion",
      patientId,
      maxAttempts: 3,
      availableAt: now,
      queuedAt: now,
      legacyTable: "guideline_jobs",
      legacyJobId: jobId,
    });
    const canonical = await context.db.query.llmJobs.findFirst({
      where: eq(llmJobs.id, jobId),
    });
    if (!canonical) throw new Error("Expected canonical job");
    return { canonical, jobId };
  }

  it("completes against the second-opinion job owner row", async () => {
    const { canonical } = await seedSecondOpinionOwner("completed");
    const terminalizer = createAnalysisOwnerTerminalizer(
      context.db,
      ANALYSIS_OWNER_DEFINITIONS["second-opinion"],
    );

    await expect(terminalizer.complete(canonical, null)).resolves.toEqual({
      repaired: false,
    });
  });

  it("fails the second-opinion job owner row", async () => {
    const { canonical, jobId } = await seedSecondOpinionOwner("queued");
    const terminalizer = createAnalysisOwnerTerminalizer(
      context.db,
      ANALYSIS_OWNER_DEFINITIONS["second-opinion"],
    );

    await expect(
      terminalizer.fail(canonical, "provider_error"),
    ).resolves.toEqual({ repaired: true });
    await expect(
      context.db.query.guidelineJobs.findFirst({
        where: eq(guidelineJobs.id, jobId),
      }),
    ).resolves.toMatchObject({
      status: "failed",
      lastError: "provider_error",
    });
  });
});
