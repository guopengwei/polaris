import { runCaseRefreshReconciler } from "@workers/case-refresh/index";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { caseRefreshMigrationCohorts, user } from "~/lib/database/schema";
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
});
