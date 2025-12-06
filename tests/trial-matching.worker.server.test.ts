import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  patientContextSnapshots,
  patientSelfReports,
  trialMatchingJobs,
  user,
} from "~/lib/database/schema";
import { triggerTrialMatchingJob } from "~/lib/services/trial-matching.worker.server";

import { createTestContext } from "./utils/test-env";

describe("trial matching worker service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    const { db } = context;
    await db.delete(trialMatchingJobs).run();
    await db.delete(patientContextSnapshots).run();
    await db.delete(user).run();
    context.queues.trialMatching.drain();
  });

  it("creates a trial matching job and enqueues a queue message", async () => {
    const { db, env } = context;
    const patientId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Patient Zero",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    const snapshotId = randomUUID();
    const contextHash = "ctx-test";
    await db.insert(patientContextSnapshots).values({
      id: snapshotId,
      patientId,
      snapshotLevel: "patient",
      summary: "Patient with EGFR mutation and Stage II disease.",
      documentIds: JSON.stringify([]),
      documentCount: 0,
      inputHash: contextHash,
      metadata: null,
      tokenCount: null,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });

    // Add a self-report so that buildPatientContext finds content
    await db.insert(patientSelfReports).values({
      id: randomUUID(),
      patientId,
      category: "symptom",
      symptom: "Cough",
      severity: "Mild",
      recordedAt: now.toISOString(),
      createdAt: now,
      updatedAt: now,
    });

    const result = await triggerTrialMatchingJob(env, {
      patientId,
      requestedBy: patientId,
      userRole: "admin",
      assessmentLimit: 3,
    });

    expect(result.jobId).toBeDefined();

    const queuedMessages = context.queues.trialMatching.drain();
    expect(queuedMessages).toHaveLength(1);
    const message = queuedMessages[0] as {
      jobId: string;
      patientId: string;
      assessmentLimit: number;
      contextHash: string;
    };
    expect(message.jobId).toBe(result.jobId);
    expect(message.patientId).toBe(patientId);
    expect(message.assessmentLimit).toBe(3);
    // The hash changes because we added a self-report which triggers a fresh snapshot
    expect(message.contextHash).not.toBe(contextHash);

    const job = await db.query.trialMatchingJobs.findFirst({
      where: (jobs, { eq }) => eq(jobs.id, result.jobId),
    });
    expect(job).not.toBeNull();
    expect(job?.patientId).toBe(patientId);
    // The snapshot ID also changes because a new snapshot is created for the new hash
    expect(job?.snapshotId).not.toBe(snapshotId);
    expect(job?.contextHash).toBe(message.contextHash);
    expect(job?.assessmentLimit).toBe(3);
    expect(job?.status).toBe("queued");
  });
});
