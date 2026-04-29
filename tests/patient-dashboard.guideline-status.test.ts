import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  guidelineAnalysisRuns,
  guidelineJobs,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

describe("patient guideline status", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let getPatientGuidelineStatus: typeof import("~/lib/services/patient-dashboard.server").getPatientGuidelineStatus;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/patient-dashboard.server");
    getPatientGuidelineStatus = module.getPatientGuidelineStatus;
  });

  beforeEach(async () => {
    await context.db.delete(guidelineAnalysisRuns);
    await context.db.delete(guidelineJobs);
    await context.db.delete(patientContextSnapshots);
    await context.db.delete(user);
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  it("reports completed when a stale queued job already has a completed analysis run", async () => {
    const now = new Date("2026-04-29T08:29:00.000Z");
    const queuedAt = new Date("2026-04-29T08:29:35.000Z");
    const generatedAt = new Date("2026-04-29T08:30:18.000Z");
    const patientId = randomUUID();
    const snapshotId = randomUUID();
    const contextHash = "guideline-context-hash";
    const guidelineId = "Central Nervous System Cancers";
    const analysisRunId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      name: "Guideline Patient",
      email: `${patientId}@example.com`,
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
      snapshotLevel: "clinical",
      inputHash: contextHash,
      documentIds: "[]",
      documentCount: 0,
      summary: "Patient context",
      metadata: null,
      tokenCount: 10,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });

    await context.db.insert(guidelineJobs).values({
      id: randomUUID(),
      type: "analysis",
      patientId,
      guidelineId,
      audience: "patient",
      contextHash,
      questionHash: null,
      language: "en",
      status: "queued",
      attempts: 1,
      maxAttempts: 5,
      lastError: "Failed query: begin\nparams: ",
      resultId: analysisRunId,
      payload: null,
      result: null,
      pdfKey: null,
      queuedAt,
      startedAt: queuedAt,
      completedAt: null,
      nextAttemptAt: new Date("2026-04-29T08:30:26.000Z"),
      createdAt: queuedAt,
      updatedAt: new Date("2026-04-29T08:30:25.000Z"),
    });

    await context.db.insert(guidelineAnalysisRuns).values({
      id: analysisRunId,
      patientId,
      guidelineId,
      audience: "patient",
      snapshotId,
      contextHash,
      language: "en",
      summary: "Completed care guidance summary",
      sections: "{}",
      analysis: "{}",
      pdfKey: null,
      status: "completed",
      currentStage: "completed",
      model: "gemini-3.1-pro-preview",
      latencyMs: 43_397,
      metadata: null,
      generatedAt,
      createdAt: queuedAt,
      updatedAt: generatedAt,
    });

    await expect(getPatientGuidelineStatus(patientId, "en")).resolves.toEqual({
      state: "completed",
      guidelineId,
      updatedAt: generatedAt.toISOString(),
    });
  });
});
