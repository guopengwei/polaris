import { runCaseRefreshReconciler } from "@workers/case-refresh/index";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { sha256Hex } from "~/lib/crypto/hash";
import {
  caseRefreshEvents,
  caseRefreshes,
  caseRefreshItems,
  caseRefreshMigrationCohorts,
  guidelineJobs,
  llmJobs,
  patientContextSnapshots,
  releaseContracts,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { runCaseRefreshHistoryBackfillBatch } from "~/lib/services/case-refresh-backfill.server";
import { createTestContext } from "./utils/test-env";

describe("Case Refresh reconciler", () => {
  const contextPromise = createTestContext({ seed: false });
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };
  let context: Awaited<typeof contextPromise>;

  beforeAll(async () => {
    context = await contextPromise;
    runtime.__CLOUDFLARE_ENV__ = context.env;
    const env = context.env as Env & { CASE_REFRESH_QUEUE: Queue };
    env.CASE_REFRESH_QUEUE = context.queues.caseRefresh;
  });

  afterAll(() => {
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("reclaims a stale durable history cohort after its queue send is lost", async () => {
    const now = new Date("2026-09-05T00:00:00.000Z");
    await context.db.insert(user).values({
      id: "case-refresh-reconciler-admin",
      name: "Admin Fixture",
      email: "case-refresh-reconciler@example.com",
      emailVerified: true,
      role: "admin",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(caseRefreshMigrationCohorts).values({
      id: "case-refresh-stale-cohort",
      status: "pending",
      phase: "inventory",
      adminUserId: "case-refresh-reconciler-admin",
      reason: "reconciler test",
      highWaterMark: new Date(now.getTime() - 120_000),
      createdAt: new Date(now.getTime() - 120_000),
      updatedAt: new Date(now.getTime() - 120_000),
    });

    await expect(
      runCaseRefreshReconciler(context.env, now),
    ).resolves.toMatchObject({ historyCohorts: 1 });
    await expect(
      context.db.query.caseRefreshMigrationCohorts.findFirst({
        where: eq(caseRefreshMigrationCohorts.id, "case-refresh-stale-cohort"),
      }),
    ).resolves.toMatchObject({
      status: "processing",
      phase: "inventory",
      consecutiveZeroScans: 0,
    });
    expect(context.queues.caseRefresh.drain()).toEqual([
      expect.objectContaining({
        type: "history_backfill",
        cohortId: "case-refresh-stale-cohort",
      }),
    ]);
  });

  it("admits only one concurrent batch for the same cohort cursor", async () => {
    const now = new Date("2026-09-05T00:10:00.000Z");
    await context.db.insert(caseRefreshMigrationCohorts).values({
      id: "case-refresh-concurrent-cohort",
      status: "pending",
      phase: "inventory",
      adminUserId: "case-refresh-reconciler-admin",
      reason: "concurrency test",
      highWaterMark: now,
      createdAt: now,
      updatedAt: now,
    });

    const results = await Promise.all([
      runCaseRefreshHistoryBackfillBatch({
        env: context.env,
        cohortId: "case-refresh-concurrent-cohort",
        now,
      }),
      runCaseRefreshHistoryBackfillBatch({
        env: context.env,
        cohortId: "case-refresh-concurrent-cohort",
        now,
      }),
    ]);
    expect(results.filter((result) => result !== null)).toHaveLength(1);
  });

  it("does not starve a nonterminal item behind old terminal items", async () => {
    const now = new Date("2026-09-05T00:10:00.000Z");
    await context.db.insert(releaseSets).values({
      id: "release-reconciler-starvation",
      gitSha: "reconciler-starvation",
      lockfileDigest: "sha256:reconciler-starvation-lock",
      migrationHighWaterMark: "0070",
      manifestDigest: "sha256:reconciler-starvation-manifest",
      status: "prepared",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(releaseContracts).values({
      id: "contract-reconciler-starvation",
      releaseSetId: "release-reconciler-starvation",
      reportFamily: "guideline_recommendation",
      model: "gemini-4-hydrogen",
      promptVersion: 1,
      schemaVersion: 1,
      policyVersion: "policy-reconciler-starvation",
      requiresPdf: false,
      createdAt: now,
    });
    await context.db.insert(patientContextSnapshots).values({
      id: "snapshot-reconciler-starvation",
      patientId: "case-refresh-reconciler-admin",
      snapshotLevel: "patient",
      schemaVersion: 1,
      inputHash: "snapshot-reconciler-starvation-hash",
      documentCount: 0,
      summary: "fixture",
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });

    const fixtureIndexes = Array.from({ length: 101 }, (_, index) => index);
    for (let offset = 0; offset < fixtureIndexes.length; offset += 10) {
      const indexes = fixtureIndexes.slice(offset, offset + 10);
      await context.db.insert(caseRefreshes).values(
        indexes.map((index) => ({
          id: `refresh-reconciler-starvation-${index}`,
          patientId: "case-refresh-reconciler-admin",
          trigger: "operator" as const,
          actorKind: "system" as const,
          actorId: "case-refresh-reconciler-admin",
          billingOwnerId: "case-refresh-reconciler-admin",
          snapshotId: "snapshot-reconciler-starvation",
          releaseSetId: "release-reconciler-starvation",
          policyVersion: "policy-reconciler-starvation",
          status: index < 100 ? ("completed" as const) : ("queued" as const),
          idempotencyKey: `refresh-reconciler-starvation-${index}`,
          completedAt: index < 100 ? now : null,
          createdAt: now,
          updatedAt: now,
        })),
      );
      await context.db.insert(llmJobs).values(
        indexes.map((index) => ({
          id: `job-reconciler-starvation-${index}`,
          worker: "guideline",
          jobType: "recommendation",
          patientId: "case-refresh-reconciler-admin",
          requestedBy: "case-refresh-reconciler-admin",
          status: "completed" as const,
          phase: "completed",
          priority: "background" as const,
          attempt: 1,
          maxAttempts: 3,
          refreshItemId: `item-reconciler-starvation-${index}`,
          ownerKind: "patient" as const,
          ownerId: "case-refresh-reconciler-admin",
          releaseSetId: "release-reconciler-starvation",
          policyVersion: "policy-reconciler-starvation",
          promptVersion: 1,
          schemaVersion: 1,
          resultRef: `job-reconciler-starvation-${index}`,
          availableAt: new Date(now.getTime() + index * 1_000),
          queuedAt: new Date(now.getTime() + index * 1_000),
          completedAt: new Date(now.getTime() + index * 1_000),
          createdAt: new Date(now.getTime() + index * 1_000),
          updatedAt: new Date(now.getTime() + index * 1_000),
        })),
      );
      await context.db.insert(caseRefreshItems).values(
        indexes.map((index) => ({
          id: `item-reconciler-starvation-${index}`,
          refreshId: `refresh-reconciler-starvation-${index}`,
          sequence: 0,
          workType: "guideline_recommendation" as const,
          canonicalJobId: `job-reconciler-starvation-${index}`,
          resultArtifactKind: index < 100 ? "guideline_jobs" : null,
          resultArtifactId:
            index < 100 ? `job-reconciler-starvation-${index}` : null,
          admissionWeight: 1,
          status: index < 100 ? ("completed" as const) : ("running" as const),
          terminalReason: index < 100 ? "validated" : null,
          completedAt: index < 100 ? now : null,
          createdAt: now,
          updatedAt: now,
        })),
      );
    }
    await context.db.insert(guidelineJobs).values({
      id: "job-reconciler-starvation-100",
      type: "recommendation",
      patientId: "case-refresh-reconciler-admin",
      status: "completed",
      result: JSON.stringify({ recommendations: ["fixture"] }),
      queuedAt: now,
      completedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const acceptedEventId = await sha256Hex(
      `case-refresh-terminal:job-reconciler-starvation-100:completed:${new Date(
        now.getTime() + 100_000,
      ).getTime()}`,
    );
    await context.db.insert(caseRefreshEvents).values({
      eventId: acceptedEventId,
      refreshId: "refresh-reconciler-starvation-100",
      refreshItemId: "item-reconciler-starvation-100",
      actorId: null,
      eventType: "canonical_job_transition",
      fromState: "running",
      toState: "completed",
      revision: 1,
      occurredAt: new Date(now.getTime() + 100_000),
      acceptedAt: new Date(now.getTime() + 100_000),
    });

    const result = await runCaseRefreshReconciler(context.env, now);
    expect(result.terminalJobs).toBe(1);
    await expect(
      context.db.query.caseRefreshItems.findFirst({
        where: eq(caseRefreshItems.id, "item-reconciler-starvation-100"),
      }),
    ).resolves.toMatchObject({ status: "completed" });
  });

  it("rotates capacity-blocked refreshes beyond the active scan limit", async () => {
    const base = new Date("2026-09-05T01:00:00.000Z");
    const indexes = Array.from({ length: 51 }, (_, index) => index);
    for (let offset = 0; offset < indexes.length; offset += 10) {
      await context.db.insert(user).values(
        indexes.slice(offset, offset + 10).map((index) => ({
          id: `patient-reconciler-fairness-${index}`,
          name: `Fairness Fixture ${index}`,
          email: `fairness-${index}@example.com`,
          emailVerified: true,
          role: "patient" as const,
          createdAt: base,
          updatedAt: base,
        })),
      );
      await context.db.insert(caseRefreshes).values(
        indexes.slice(offset, offset + 10).map((index) => ({
          id: `refresh-reconciler-fairness-${index}`,
          patientId: `patient-reconciler-fairness-${index}`,
          trigger: "operator" as const,
          actorKind: "system" as const,
          actorId: null,
          billingOwnerId: `patient-reconciler-fairness-${index}`,
          snapshotId: "snapshot-reconciler-starvation",
          releaseSetId: "release-reconciler-starvation",
          policyVersion: "policy-reconciler-starvation",
          status: "planned" as const,
          idempotencyKey: `refresh-reconciler-fairness-${index}`,
          createdAt: new Date(base.getTime() + index * 1_000),
          updatedAt: new Date(base.getTime() + index * 1_000),
        })),
      );
    }

    await runCaseRefreshReconciler(
      context.env,
      new Date("2026-09-05T02:00:00.000Z"),
    );
    await runCaseRefreshReconciler(
      context.env,
      new Date("2026-09-05T02:01:00.000Z"),
    );

    await expect(
      context.db.query.caseRefreshes.findFirst({
        where: eq(caseRefreshes.id, "refresh-reconciler-fairness-50"),
      }),
    ).resolves.toMatchObject({
      updatedAt: new Date(base.getTime() + 50_000),
      nextReconcileAt: new Date("2026-09-05T02:02:00.000Z"),
    });
  });
});
