import { randomUUID } from "node:crypto";
import { markGuidelineJobCompleted } from "@workers/guideline/persistence";
import type { GuidelineRouteContext } from "@workers/guideline/shared";
import { createWorkerContext } from "@workers/shared/context";
import { createGuidelineOwnerTerminalizer } from "@workers/shared/llm-jobs/owner-terminalizers";
import { sweepStuckLlmJobs } from "@workers/shared/llm-jobs/sweeper";
import { terminalizeLlmJob } from "@workers/shared/llm-jobs/terminalizer";
import { asc, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import {
  creditBalances,
  creditTransactions,
  guidelineJobs,
  jobPaymentRecords,
  llmJobs,
  user,
} from "~/lib/database/schema";
import { processJobPayment } from "~/lib/services/payment-gate.server";
import { createTestContext } from "./utils/test-env";

describe("not-applicable guideline payment", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  beforeEach(async () => {
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(creditTransactions).run();
    await context.db.delete(creditBalances).run();
    await context.db.delete(llmJobs).run();
    await context.db.delete(guidelineJobs).run();
    await context.db.delete(user).run();
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it.each([
    "legacy",
    "canonical",
    "recovered intent",
    "applicable canonical result",
  ])(
    "settles the snapshot-bound recommendation and its reserved credits (%s)",
    async (mode) => {
      const patientId = randomUUID();
      const jobId = randomUUID();
      const now = new Date();
      await context.db.insert(user).values({
        id: patientId,
        email: `${patientId}@example.com`,
        name: "Expected empty guideline patient",
        emailVerified: true,
        role: "patient",
        createdAt: now,
        updatedAt: now,
      });
      await context.db.insert(creditBalances).values({
        userId: patientId,
        balance: CREDITS_PER_ANALYSIS,
        reservedBalance: 0,
        lifetimePurchased: CREDITS_PER_ANALYSIS,
        lifetimeUsed: 0,
        freeTrialUsed: 200,
        createdAt: now,
        updatedAt: now,
      });
      const payment = await processJobPayment(
        patientId,
        "patient",
        jobId,
        "guideline_recommendation",
      );
      expect(payment.canProceed).toBe(true);
      await context.db.insert(guidelineJobs).values({
        id: jobId,
        type: "recommendation",
        patientId,
        contextHash: "snapshot-hash-not-applicable",
        language: "en",
        status: "processing",
        attempts: 1,
        maxAttempts: 3,
        queuedAt: now,
        startedAt: now,
        createdAt: now,
        updatedAt: now,
      });
      const traceId = randomUUID();
      const canonical = mode !== "legacy";
      const applicable = mode === "applicable canonical result";
      if (canonical) {
        await context.db.insert(llmJobs).values({
          id: jobId,
          worker: "guideline",
          jobType: "recommendation",
          patientId,
          requestedBy: patientId,
          status: "processing",
          attempt: 1,
          traceId,
          claimedAt: now,
          leaseExpiresAt: new Date(now.getTime() + 60_000),
          phase: "default",
          idempotencyKey: jobId,
          payload: "{}",
          legacyTable: "guideline_jobs",
          legacyJobId: jobId,
          queuedAt: now,
          availableAt: now,
          createdAt: now,
          updatedAt: now,
        });
      }
      const execution = {
        waitUntil() {},
        passThroughOnException() {},
      } as unknown as ExecutionContext;
      const routeContext = {
        ...createWorkerContext(
          "guideline-worker",
          new Request("https://guideline.internal/test"),
          context.env,
          execution,
        ),
        params: {},
        executionGuard: canonical ? { jobId, attempt: 1, traceId } : null,
      } as GuidelineRouteContext;
      const job = await context.db.query.guidelineJobs.findFirst({
        where: eq(guidelineJobs.id, jobId),
      });
      if (!job) throw new Error("guideline job missing");

      await markGuidelineJobCompleted(
        routeContext,
        job,
        {
          result: {
            patientId,
            contextHash: "snapshot-hash-not-applicable",
            recommendations: applicable ? [{ guidelineId: "care-plan" }] : [],
          },
        },
        "recommendation",
        applicable ? "result" : "not_applicable",
      );

      if (canonical) {
        const outcome = { status: "completed" } as const;
        if (mode === "recovered intent") {
          await context.db
            .update(llmJobs)
            .set({ terminalOutcome: JSON.stringify(outcome) })
            .where(eq(llmJobs.id, jobId));
        }
        if (mode === "recovered intent") {
          await sweepStuckLlmJobs(context.db, context.env.GUIDELINE_QUEUE, {
            worker: "guideline",
            nowMs: now.getTime() + 120_000,
            ownerTerminalizer: createGuidelineOwnerTerminalizer(context.db),
          });
          expect(
            await context.db.query.llmJobs.findFirst({
              where: eq(llmJobs.id, jobId),
            }),
          ).toMatchObject({ status: "completed" });
        }
        const settlement = {
          jobId,
          attempt: 1,
          traceId,
          outcome,
          owner: createGuidelineOwnerTerminalizer(context.db),
        };
        expect(await terminalizeLlmJob(context.db, settlement)).toBe(true);
        expect(await terminalizeLlmJob(context.db, settlement)).toBe(true);
      }
      await expect(
        context.db.query.guidelineJobs.findFirst({
          where: eq(guidelineJobs.id, jobId),
        }),
      ).resolves.toMatchObject({ status: "completed" });
      await expect(
        context.db.query.jobPaymentRecords.findFirst({
          where: eq(jobPaymentRecords.jobId, jobId),
        }),
      ).resolves.toMatchObject({
        paymentStatus: applicable ? "charged" : "refunded",
      });
      await expect(
        context.db.query.creditBalances.findFirst({
          where: eq(creditBalances.userId, patientId),
        }),
      ).resolves.toMatchObject({
        balance: applicable ? 0 : CREDITS_PER_ANALYSIS,
        reservedBalance: 0,
      });
      const transactions = await context.db.query.creditTransactions.findMany({
        orderBy: asc(creditTransactions.createdAt),
      });
      expect(transactions.map((transaction) => transaction.type)).toEqual(
        applicable
          ? ["reservation", "usage", "release"]
          : ["reservation", "refund"],
      );
    },
  );
});
