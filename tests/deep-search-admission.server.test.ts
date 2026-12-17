import { randomUUID } from "node:crypto";
import { createLlmJob } from "@workers/shared/llm-jobs/runtime";
import {
  finalizeJobPayment,
  reconcileTransitionalJobPayments,
} from "@workers/shared/payment";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildVersionedAnalysisKey } from "~/lib/analysis-report/prompt-contract";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  creditBalances,
  creditTransactions,
  deepSearchReports,
  llmJobs,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";
import { requestPersistedAnalysisReportUpgrade } from "~/lib/services/analysis-report-upgrade-request.server";
import { triggerDeepSearch } from "~/lib/services/deep-search-worker.server";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";
import { seedLineageSnapshot } from "./utils/analysis-lineage-fixtures";
import { createTestContext } from "./utils/test-env";

vi.mock("~/lib/services/patient-context.server", async (importOriginal) => ({
  ...(await importOriginal<
    typeof import("~/lib/services/patient-context.server")
  >()),
  ensureLatestSnapshot: vi.fn(),
}));

describe("Deep Search admission receipts", () => {
  const userQuery = "Literature for lung cancer diagnosis";
  const contextHash = "shared-synthetic-input-identity";
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeEach(async () => {
    context = await createTestContext({ seed: false });
    Object.assign(globalThis, { __CLOUDFLARE_ENV__: context.env });
    Object.assign(context.env, {
      ANALYSIS_REPORT_V2_DEEP_SEARCH: "true",
      GROUNDED_EVIDENCE_V1_DEEP_SEARCH: "true",
    });
    vi.mocked(ensureLatestSnapshot).mockImplementation(
      async (_db, patientId) =>
        (await context.db.query.patientContextSnapshots.findFirst({
          where: eq(patientContextSnapshots.patientId, patientId),
        })) ?? null,
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(globalThis, "__CLOUDFLARE_ENV__");
    context?.dispose();
  });

  async function seed() {
    const patientId = randomUUID();
    const snapshotId = randomUUID();
    const at = new Date();
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.test`,
      name: "Synthetic",
      role: "patient",
      emailVerified: true,
      createdAt: at,
      updatedAt: at,
    });
    await seedLineageSnapshot(context.db, {
      patientId,
      snapshotId,
      contextHash,
      at,
      summary: "Synthetic lung cancer context",
    });
    return {
      patientId,
      requestedBy: patientId,
      userRole: "patient",
      userQuery,
      snapshotId,
    };
  }

  it("blocks launches and upgrades before writing a receipt when disabled", async () => {
    const input = await seed();
    vi.mocked(ensureLatestSnapshot).mockClear();
    Object.assign(context.env, { GROUNDED_EVIDENCE_V1_DEEP_SEARCH: "false" });
    await expect(triggerDeepSearch(context.env, input)).rejects.toMatchObject({
      statusCode: 503,
    });
    await expect(
      requestPersistedAnalysisReportUpgrade({
        env: context.env,
        engine: "deep_search",
        actor: { id: input.patientId, role: input.userRole },
        artifactId: randomUUID(),
      }),
    ).rejects.toThrow("while Deep Search is disabled");
    expect(ensureLatestSnapshot).not.toHaveBeenCalled();
    expect(
      await context.db.query.analysisReportUpgradeGrants.findMany(),
    ).toHaveLength(0);
    expect(await context.db.query.jobPaymentRecords.findMany()).toHaveLength(0);
    expect(await context.db.query.deepSearchReports.findMany()).toHaveLength(0);
    expect(await context.db.query.llmJobs.findMany()).toHaveLength(0);
    expect(context.queues.deepSearch.drain()).toHaveLength(0);
  });

  it("uses just one replacement and reservation under concurrent retries, then reuses its completed report", async () => {
    const input = await seed();
    const { db, env } = context;
    Object.assign(env, { FREE_TRIAL_CREDITS: "0" });
    const now = new Date();
    const startingCredits = CREDITS_PER_ANALYSIS;
    await db.insert(creditBalances).values({
      userId: input.patientId,
      balance: startingCredits,
      createdAt: now,
      updatedAt: now,
    });
    const original = await triggerDeepSearch(env, input);
    await db
      .update(deepSearchReports)
      .set({ status: "failed" })
      .where(eq(deepSearchReports.id, original.reportId));
    await finalizeJobPayment(db, original.reportId, "deep_search", false);
    await db
      .update(llmJobs)
      .set({ status: "failed" })
      .where(eq(llmJobs.id, original.reportId));
    context.queues.deepSearch.drain();

    const results = await Promise.all(
      Array.from({ length: 8 }, () => triggerDeepSearch(env, input)),
    );
    const replacement = results[0]?.reportId;
    if (!replacement) throw new Error("Missing replacement receipt");
    expect(replacement).not.toBe(original.reportId);
    expect(new Set(results.map(({ reportId }) => reportId))).toEqual(
      new Set([replacement]),
    );
    expect(await db.query.deepSearchReports.findMany()).toHaveLength(2);
    expect(await db.query.llmJobs.findMany()).toHaveLength(2);
    expect(context.queues.deepSearch.drain()).toHaveLength(1);
    const receipts = await db.query.jobPaymentRecords.findMany();
    expect(receipts).toHaveLength(2);
    expect(receipts).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          jobId: original.reportId,
          paymentStatus: "refunded",
        }),
        expect.objectContaining({
          jobId: replacement,
          paymentStatus: "reserved",
        }),
      ]),
    );

    await db
      .update(deepSearchReports)
      .set({ status: "completed", fullReport: "Synthetic report" })
      .where(eq(deepSearchReports.id, replacement));
    await finalizeJobPayment(db, replacement, "deep_search", true);
    await db
      .update(llmJobs)
      .set({ status: "completed" })
      .where(eq(llmJobs.id, replacement));
    expect(await triggerDeepSearch(env, input)).toMatchObject({
      reportId: replacement,
    });
    expect(await db.query.jobPaymentRecords.findMany()).toHaveLength(2);
    const ledger = await db.query.creditTransactions.findMany({
      where: eq(creditTransactions.jobId, replacement),
    });
    expect(ledger.map(({ type }) => type).sort()).toEqual([
      "release",
      "reservation",
      "usage",
    ]);
    expect(
      await db.query.creditBalances.findFirst({
        where: eq(creditBalances.userId, input.patientId),
      }),
    ).toMatchObject({
      balance: startingCredits - CREDITS_PER_ANALYSIS,
      reservedBalance: 0,
    });
  });

  it("does not open a successor while a terminal job has an unsettled payment", async () => {
    const input = await seed();
    const { db, env } = context;
    const { reportId } = await triggerDeepSearch(env, input);
    await db
      .update(deepSearchReports)
      .set({ status: "failed" })
      .where(eq(deepSearchReports.id, reportId));
    await db
      .update(llmJobs)
      .set({ status: "failed" })
      .where(eq(llmJobs.id, reportId));
    await expect(triggerDeepSearch(env, input)).rejects.toThrow(
      "deep_search_payment_reconciliation_pending",
    );
    expect(await db.query.llmJobs.findMany()).toHaveLength(1);
    expect(await db.query.jobPaymentRecords.findMany()).toHaveLength(1);
    await finalizeJobPayment(db, reportId, "deep_search", false);
    expect((await triggerDeepSearch(env, input)).reportId).not.toBe(reportId);
  });

  it("finds a durable admission after its database acknowledgement is lost", async () => {
    const input = await seed();
    const { db, env } = context;
    const prepare = env.DB.prepare.bind(env.DB);
    let lostAck = 0;
    const intercept = vi
      .spyOn(env.DB, "prepare")
      .mockImplementation((query) => {
        const statement = prepare(query);
        if (!query.startsWith('insert into "llm_jobs"')) return statement;
        const bind = statement.bind.bind(statement);
        vi.spyOn(statement, "bind").mockImplementation((...args: unknown[]) => {
          const bound = bind(...args);
          const raw = bound.raw.bind(bound);
          vi.spyOn(bound, "raw").mockImplementation(async () => {
            await raw();
            lostAck++;
            throw new Error("synthetic loss of durable insert acknowledgement");
          });
          return bound;
        });
        return statement;
      });
    let reportId: string;
    try {
      ({ reportId } = await triggerDeepSearch(env, input));
    } finally {
      intercept.mockRestore();
    }
    expect(lostAck).toBe(1);
    expect(await triggerDeepSearch(env, input)).toMatchObject({ reportId });
    expect(await db.query.deepSearchReports.findMany()).toMatchObject([
      { id: reportId, status: "queued" },
    ]);
    expect(await db.query.llmJobs.findMany()).toMatchObject([
      { id: reportId, status: "queued", dispatchPendingAt: expect.any(Date) },
    ]);
    expect(await db.query.jobPaymentRecords.findMany()).toMatchObject([
      { jobId: reportId, paymentStatus: "free_trial" },
    ]);
    await reconcileTransitionalJobPayments(db, new Date(Date.now() + 60_000));
    expect(await db.query.jobPaymentRecords.findMany()).toMatchObject([
      { jobId: reportId, paymentStatus: "free_trial" },
    ]);
  });

  it("never leaves a queued owner when report admission fails and reconciles the held credit before retry", async () => {
    const input = await seed();
    const { db, env } = context;
    await env.DB.exec(`CREATE TRIGGER test_block_deep_search_owner
      BEFORE INSERT ON deep_search_reports BEGIN
        SELECT RAISE(ABORT, 'synthetic owner write failure');
      END;`);
    try {
      await expect(triggerDeepSearch(env, input)).rejects.toThrow();
      await expect(triggerDeepSearch(env, input)).rejects.toThrow();
      expect(await db.query.deepSearchReports.findMany()).toHaveLength(0);
      expect(await db.query.llmJobs.findMany()).toHaveLength(0);
      expect(await db.query.jobPaymentRecords.findMany()).toMatchObject([
        { paymentStatus: "free_trial" },
      ]);
    } finally {
      await env.DB.exec("DROP TRIGGER test_block_deep_search_owner;");
    }
    await reconcileTransitionalJobPayments(db, new Date(Date.now() + 60_000));
    expect(await db.query.jobPaymentRecords.findMany()).toMatchObject([
      { paymentStatus: "refunded" },
    ]);
    const accepted = await triggerDeepSearch(env, input);
    expect(await db.query.deepSearchReports.findMany()).toMatchObject([
      { id: accepted.reportId },
    ]);
    expect(await db.query.llmJobs.findMany()).toMatchObject([
      { id: accepted.reportId },
    ]);
    expect(context.queues.deepSearch.drain()).toHaveLength(1);
  });

  it("admits an authorized upgrade using only its existing zero-credit grant", async () => {
    const input = await seed();
    const { db, env } = context;
    const artifactId = randomUUID();
    const now = new Date();
    await db.insert(deepSearchReports).values({
      id: artifactId,
      patientId: input.patientId,
      userQuery,
      status: "completed",
      fullReport: "Synthetic historical report",
      createdAt: now,
      updatedAt: now,
    });
    const request = {
      env,
      engine: "deep_search" as const,
      actor: { id: input.patientId, role: input.userRole },
      artifactId,
    };
    const accepted = await requestPersistedAnalysisReportUpgrade(request);
    expect(accepted.status).toBe("scheduled");
    expect(accepted.jobId).not.toBe(artifactId);
    expect(await requestPersistedAnalysisReportUpgrade(request)).toMatchObject({
      status: "active",
      jobId: accepted.jobId,
    });
    expect(await db.query.jobPaymentRecords.findMany()).toMatchObject([
      {
        jobId: accepted.jobId,
        paymentStatus: "free_upgrade",
        creditsCharged: 0,
      },
    ]);
    expect(await db.query.creditTransactions.findMany()).toHaveLength(0);
    expect(await db.query.llmJobs.findMany()).toMatchObject([
      { id: accepted.jobId },
    ]);
  });

  it("keeps identical snapshots in different patients separate for the same payer", async () => {
    const first = await seed();
    const second = await seed();
    const { db, env } = context;
    const [firstReceipt, secondReceipt] = await Promise.all([
      triggerDeepSearch(env, { ...first, userRole: "caregiver" }),
      triggerDeepSearch(env, {
        ...second,
        requestedBy: first.requestedBy,
        userRole: "caregiver",
      }),
    ]);
    expect(firstReceipt.reportId).not.toBe(secondReceipt.reportId);
    const owners = await db.query.deepSearchReports.findMany();
    expect(owners).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: firstReceipt.reportId,
          patientId: first.patientId,
        }),
        expect.objectContaining({
          id: secondReceipt.reportId,
          patientId: second.patientId,
        }),
      ]),
    );
    expect(await db.query.jobPaymentRecords.findMany()).toHaveLength(2);
  });

  it("finds a legacy random-key successor only for its own patient", async () => {
    const input = await seed();
    const otherPatient = await seed();
    const { db, env } = context;
    const now = new Date();
    const baseKey = buildVersionedAnalysisKey({
      engine: "deep_search",
      inputHash: contextHash,
      promptVersion: 5,
      schemaVersion: 2,
      audience: "patient",
      language: "en",
      dependencyKey: `exact-citations-topic-v2:${await sha256Hex(userQuery)}`,
    });
    const successor = randomUUID();
    await db.insert(deepSearchReports).values([
      {
        id: randomUUID(),
        patientId: input.patientId,
        userQuery,
        status: "failed",
        generationKey: baseKey,
        promptVersion: 5,
        schemaVersion: 2,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: successor,
        patientId: input.patientId,
        userQuery,
        status: "queued",
        generationKey: `${baseKey}:retry-${successor}`,
        promptVersion: 5,
        schemaVersion: 2,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    await createLlmJob(db, {
      id: successor,
      worker: "deep-search",
      jobType: "deep-search",
      patientId: input.patientId,
    });

    expect(await triggerDeepSearch(env, input)).toEqual({
      reportId: successor,
      paymentRecordId: null,
    });
    expect(await db.query.jobPaymentRecords.findMany()).toHaveLength(0);
    const received = await triggerDeepSearch(env, otherPatient);
    expect(received.reportId).not.toBe(successor);
    expect(
      await db.query.deepSearchReports.findFirst({
        where: eq(deepSearchReports.id, received.reportId),
      }),
    ).toMatchObject({ patientId: otherPatient.patientId });
  });
});
