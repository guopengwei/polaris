import { randomUUID } from "node:crypto";
import {
  ensureClaimableLlmJob,
  renewLlmJobLease,
} from "@workers/shared/llm-jobs/runtime";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { llmJobs, user } from "~/lib/database/schema";

import { createTestContext } from "./utils/test-env";

describe("LLM job runtime helpers", () => {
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
    await context.db.delete(llmJobs).run();
    await context.db.delete(user).run();
  });

  async function seedPatient(patientId: string, at: Date) {
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Runtime Helper Patient",
      preferredLanguage: null,
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: at,
      updatedAt: at,
    });
  }

  async function seedCanonicalJob(input: {
    jobId: string;
    patientId: string;
    status: "queued" | "processing" | "completed" | "failed" | "canceled";
    at: Date;
    availableAt?: Date;
    attempt?: number;
    sweepAttempts?: number;
    claimedAt?: Date | null;
    leaseExpiresAt?: Date | null;
    completedAt?: Date | null;
    lastError?: string | null;
  }) {
    await context.db.insert(llmJobs).values({
      id: input.jobId,
      worker: "guideline",
      jobType: "analysis",
      patientId: input.patientId,
      requestedBy: input.patientId,
      status: input.status,
      phase: "default",
      priority: "interactive",
      attempt: input.attempt ?? (input.status === "processing" ? 2 : 0),
      maxAttempts: 5,
      sweepAttempts: input.sweepAttempts ?? 0,
      traceId: input.status === "processing" ? "trace-processing" : null,
      idempotencyKey: `runtime-helper-${input.jobId}`,
      payload: JSON.stringify({ original: true }),
      resultRef: null,
      lastError: input.lastError ?? null,
      availableAt: input.availableAt ?? input.at,
      queuedAt: input.at,
      claimedAt: input.claimedAt ?? null,
      leaseExpiresAt: input.leaseExpiresAt ?? null,
      completedAt: input.completedAt ?? null,
      createdAt: input.at,
      updatedAt: input.at,
    });
  }

  function ensureInput(input: { jobId: string; patientId: string }) {
    return {
      id: input.jobId,
      worker: "guideline" as const,
      jobType: "analysis",
      patientId: input.patientId,
      requestedBy: input.patientId,
      phase: "default",
      priority: "interactive" as const,
      maxAttempts: 5,
      payload: { refreshed: true },
      legacyTable: "guideline_jobs",
      legacyJobId: input.jobId,
    };
  }

  function createQueuedClaimRaceDb(input: {
    jobId: string;
    claimedAt: Date;
    leaseExpiresAt: Date;
  }): typeof context.db {
    return new Proxy(context.db, {
      get(target, prop, receiver) {
        if (prop !== "update") {
          return Reflect.get(target, prop, receiver);
        }

        return (table: typeof llmJobs) => {
          const updateBuilder = target.update(table);

          return {
            set(values: Partial<typeof llmJobs.$inferInsert>) {
              const setBuilder = updateBuilder.set(values);
              const isQueuedRefresh =
                table === llmJobs &&
                values.status === "queued" &&
                values.claimedAt === null &&
                values.leaseExpiresAt === null;

              if (!isQueuedRefresh) {
                return setBuilder;
              }

              return {
                where(condition: Parameters<typeof setBuilder.where>[0]) {
                  const whereBuilder = setBuilder.where(condition);

                  return {
                    async returning() {
                      await target
                        .update(llmJobs)
                        .set({
                          status: "processing",
                          attempt: 1,
                          traceId: "race-claim",
                          claimedAt: input.claimedAt,
                          leaseExpiresAt: input.leaseExpiresAt,
                          updatedAt: input.claimedAt,
                        })
                        .where(eq(llmJobs.id, input.jobId))
                        .run();

                      return whereBuilder.returning();
                    },
                  };
                },
              };
            },
          };
        };
      },
    }) as typeof context.db;
  }

  function createQueuedBackoffRaceDb(input: {
    jobId: string;
    availableAt: Date;
    updatedAt: Date;
  }): typeof context.db {
    return new Proxy(context.db, {
      get(target, prop, receiver) {
        if (prop !== "update") {
          return Reflect.get(target, prop, receiver);
        }

        return (table: typeof llmJobs) => {
          const updateBuilder = target.update(table);

          return {
            set(values: Partial<typeof llmJobs.$inferInsert>) {
              const setBuilder = updateBuilder.set(values);
              const isQueuedRefresh =
                table === llmJobs &&
                values.status === "queued" &&
                values.claimedAt === null &&
                values.leaseExpiresAt === null;

              if (!isQueuedRefresh) {
                return setBuilder;
              }

              return {
                where(condition: Parameters<typeof setBuilder.where>[0]) {
                  const whereBuilder = setBuilder.where(condition);

                  return {
                    async returning() {
                      await target
                        .update(llmJobs)
                        .set({
                          status: "queued",
                          attempt: 4,
                          sweepAttempts: 3,
                          lastError: "rate limited again",
                          availableAt: input.availableAt,
                          updatedAt: input.updatedAt,
                        })
                        .where(eq(llmJobs.id, input.jobId))
                        .run();

                      return whereBuilder.returning();
                    },
                  };
                },
              };
            },
          };
        };
      },
    }) as typeof context.db;
  }

  function createQueuedSweepRaceDb(input: {
    jobId: string;
    updatedAt: Date;
  }): typeof context.db {
    return new Proxy(context.db, {
      get(target, prop, receiver) {
        if (prop !== "update") {
          return Reflect.get(target, prop, receiver);
        }

        return (table: typeof llmJobs) => {
          const updateBuilder = target.update(table);

          return {
            set(values: Partial<typeof llmJobs.$inferInsert>) {
              const setBuilder = updateBuilder.set(values);
              const isQueuedRefresh =
                table === llmJobs &&
                values.status === "queued" &&
                values.claimedAt === null &&
                values.leaseExpiresAt === null;

              if (!isQueuedRefresh) {
                return setBuilder;
              }

              return {
                where(condition: Parameters<typeof setBuilder.where>[0]) {
                  const whereBuilder = setBuilder.where(condition);

                  return {
                    async returning() {
                      await target
                        .update(llmJobs)
                        .set({
                          status: "queued",
                          sweepAttempts: 2,
                          traceId: null,
                          claimedAt: null,
                          leaseExpiresAt: null,
                          completedAt: null,
                          lastError: "swept stale lease",
                          updatedAt: input.updatedAt,
                        })
                        .where(eq(llmJobs.id, input.jobId))
                        .run();

                      return whereBuilder.returning();
                    },
                  };
                },
              };
            },
          };
        };
      },
    }) as typeof context.db;
  }

  it("does not reset terminal failed or canceled rows", async () => {
    const now = new Date();
    const patientId = randomUUID();
    const failedId = randomUUID();
    const canceledId = randomUUID();
    await seedPatient(patientId, now);
    await seedCanonicalJob({
      jobId: failedId,
      patientId,
      status: "failed",
      at: now,
      completedAt: now,
      lastError: "provider failed",
    });
    await seedCanonicalJob({
      jobId: canceledId,
      patientId,
      status: "canceled",
      at: now,
      completedAt: now,
      lastError: "canceled by user",
    });

    const failed = await ensureClaimableLlmJob(
      context.db,
      ensureInput({ jobId: failedId, patientId }),
    );
    const canceled = await ensureClaimableLlmJob(
      context.db,
      ensureInput({ jobId: canceledId, patientId }),
    );

    expect(failed.shouldEnqueue).toBe(false);
    expect(canceled.shouldEnqueue).toBe(false);

    const rows = await context.db.query.llmJobs.findMany();
    expect(rows.find((row) => row.id === failedId)?.status).toBe("failed");
    expect(rows.find((row) => row.id === failedId)?.lastError).toBe(
      "provider failed",
    );
    expect(rows.find((row) => row.id === canceledId)?.status).toBe("canceled");
    expect(rows.find((row) => row.id === canceledId)?.lastError).toBe(
      "canceled by user",
    );
  });

  it("does not clear a processing lease or enqueue another message", async () => {
    const now = new Date();
    const patientId = randomUUID();
    const jobId = randomUUID();
    const claimedAt = new Date(now.getTime() - 30_000);
    const leaseExpiresAt = new Date(now.getTime() + 10 * 60_000);
    await seedPatient(patientId, now);
    await seedCanonicalJob({
      jobId,
      patientId,
      status: "processing",
      at: now,
      claimedAt,
      leaseExpiresAt,
    });
    const before = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });

    const result = await ensureClaimableLlmJob(
      context.db,
      ensureInput({ jobId, patientId }),
    );

    expect(result.shouldEnqueue).toBe(false);

    const row = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(row?.status).toBe("processing");
    expect(row?.attempt).toBe(2);
    expect(row?.traceId).toBe("trace-processing");
    expect(row?.claimedAt).toEqual(before?.claimedAt);
    expect(row?.leaseExpiresAt).toEqual(before?.leaseExpiresAt);
  });

  it("converges concurrent missing-row recovery without throwing", async () => {
    const now = new Date();
    const patientId = randomUUID();
    const jobId = randomUUID();
    await seedPatient(patientId, now);

    const results = await Promise.all([
      ensureClaimableLlmJob(context.db, ensureInput({ jobId, patientId })),
      ensureClaimableLlmJob(context.db, ensureInput({ jobId, patientId })),
    ]);

    expect(results.map((result) => result.job.id)).toEqual([jobId, jobId]);
    expect(results.every((result) => result.shouldEnqueue)).toBe(true);

    const rows = await context.db.query.llmJobs.findMany({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.status).toBe("queued");
    expect(rows[0]?.claimedAt).toBeNull();
    expect(rows[0]?.leaseExpiresAt).toBeNull();
  });

  it("does not clear a processing lease when a queued row is claimed during refresh", async () => {
    const now = new Date();
    const patientId = randomUUID();
    const jobId = randomUUID();
    const claimedAt = new Date(now.getTime() + 1_000);
    const leaseExpiresAt = new Date(now.getTime() + 10 * 60_000);
    await seedPatient(patientId, now);
    await seedCanonicalJob({
      jobId,
      patientId,
      status: "queued",
      at: now,
    });

    const result = await ensureClaimableLlmJob(
      createQueuedClaimRaceDb({ jobId, claimedAt, leaseExpiresAt }),
      ensureInput({ jobId, patientId }),
    );

    expect(result.shouldEnqueue).toBe(false);

    const row = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(row?.status).toBe("processing");
    expect(row?.attempt).toBe(1);
    expect(row?.traceId).toBe("race-claim");
    expect(row?.claimedAt).toBeInstanceOf(Date);
    expect(row?.leaseExpiresAt).toBeInstanceOf(Date);
    expect(row?.leaseExpiresAt?.getTime()).toBeGreaterThan(
      row?.claimedAt?.getTime() ?? 0,
    );
  });

  it("renews only the lease owned by the current processing attempt", async () => {
    const now = new Date(Math.floor(Date.now() / 1000) * 1000);
    const patientId = randomUUID();
    const jobId = randomUUID();
    await seedPatient(patientId, now);
    await seedCanonicalJob({
      jobId,
      patientId,
      status: "processing",
      at: now,
      attempt: 2,
      claimedAt: now,
      leaseExpiresAt: new Date(now.getTime() + 60_000),
    });

    await expect(
      renewLlmJobLease(context.db, {
        jobId,
        attempt: 2,
        traceId: "stale-trace",
        leaseMs: 15 * 60_000,
        nowMs: now.getTime() + 1_000,
      }),
    ).resolves.toBe(false);

    await expect(
      renewLlmJobLease(context.db, {
        jobId,
        attempt: 2,
        traceId: "trace-processing",
        leaseMs: 15 * 60_000,
        nowMs: now.getTime() + 2_000,
      }),
    ).resolves.toBe(true);

    const row = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(row?.leaseExpiresAt).toEqual(
      new Date(now.getTime() + 2_000 + 15 * 60_000),
    );
  });

  it("does not reset queued jobs that are still waiting for retry backoff", async () => {
    const now = new Date();
    const patientId = randomUUID();
    const jobId = randomUUID();
    const availableAt = new Date(now.getTime() + 5 * 60_000);
    await seedPatient(patientId, now);
    await seedCanonicalJob({
      jobId,
      patientId,
      status: "queued",
      at: now,
      availableAt,
      attempt: 3,
      sweepAttempts: 2,
      lastError: "rate limited",
    });
    const before = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });

    const result = await ensureClaimableLlmJob(
      context.db,
      ensureInput({ jobId, patientId }),
    );

    expect(result.shouldEnqueue).toBe(false);

    const row = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(row?.status).toBe("queued");
    expect(row?.attempt).toBe(3);
    expect(row?.sweepAttempts).toBe(2);
    expect(row?.lastError).toBe("rate limited");
    expect(row?.availableAt).toEqual(before?.availableAt);
    expect(row?.payload).toBe(JSON.stringify({ original: true }));
  });

  it("does not clear retry backoff when a queued job is rescheduled during refresh", async () => {
    const now = new Date(Math.floor(Date.now() / 1000) * 1000);
    const patientId = randomUUID();
    const jobId = randomUUID();
    const availableAt = new Date(now.getTime() + 5 * 60_000);
    await seedPatient(patientId, now);
    await seedCanonicalJob({
      jobId,
      patientId,
      status: "queued",
      at: now,
      attempt: 1,
      sweepAttempts: 1,
      lastError: "rate limited",
    });

    const result = await ensureClaimableLlmJob(
      createQueuedBackoffRaceDb({
        jobId,
        availableAt,
        updatedAt: new Date(now.getTime() + 1_000),
      }),
      ensureInput({ jobId, patientId }),
    );

    expect(result.shouldEnqueue).toBe(false);

    const row = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(row?.status).toBe("queued");
    expect(row?.attempt).toBe(4);
    expect(row?.sweepAttempts).toBe(3);
    expect(row?.lastError).toBe("rate limited again");
    expect(row?.availableAt).toEqual(availableAt);
    expect(row?.payload).toBe(JSON.stringify({ original: true }));
  });

  it("does not clobber a queued job reclaimed by the sweeper during refresh", async () => {
    const now = new Date(Math.floor(Date.now() / 1000) * 1000);
    const patientId = randomUUID();
    const jobId = randomUUID();
    await seedPatient(patientId, now);
    await seedCanonicalJob({
      jobId,
      patientId,
      status: "queued",
      at: now,
      attempt: 1,
      sweepAttempts: 1,
      lastError: "lease expired",
    });

    const result = await ensureClaimableLlmJob(
      createQueuedSweepRaceDb({
        jobId,
        updatedAt: new Date(now.getTime() + 1_000),
      }),
      ensureInput({ jobId, patientId }),
    );

    expect(result.shouldEnqueue).toBe(false);

    const row = await context.db.query.llmJobs.findFirst({
      where: (table, { eq }) => eq(table.id, jobId),
    });
    expect(row?.status).toBe("queued");
    expect(row?.attempt).toBe(1);
    expect(row?.sweepAttempts).toBe(2);
    expect(row?.lastError).toBe("swept stale lease");
    expect(row?.payload).toBe(JSON.stringify({ original: true }));
  });
});
