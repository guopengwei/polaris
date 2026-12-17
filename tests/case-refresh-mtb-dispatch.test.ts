import { admitReadyCaseRefreshItems } from "@workers/case-refresh/orchestrator";
import { reconcileMissingMtbReviews } from "@workers/case-refresh/recovery";
import { loadPinnedTumorBoardSources } from "@workers/molecular-tumor-board/sources";
import { sweepStuckMolecularTumorBoardTasks } from "@workers/molecular-tumor-board/sweeper";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { settleStoppedCaseWork } from "~/lib/case-refresh/execution";
import { getWorkloadDefinition } from "~/lib/case-refresh/workloads";
import {
  aiTasks,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
  creditTransactions,
  llmJobs,
  molecularTumorBoardReports,
  patientContextSnapshots,
  patientProfiles,
  patientSnapshotHeads,
  releaseContracts,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { operateCaseRefresh } from "~/lib/services/case-refresh-operations.server";
import { listMolecularTumorBoardTasks } from "~/lib/services/molecular-tumor-board.server";
import { getPatientActionDetails } from "~/lib/services/patient-action-queries.server";
import {
  resolvePatientAction,
  resumePatientResolutionCommands,
} from "~/lib/services/patient-action-resolution.server";
import { processJobPayment } from "~/lib/services/payment-gate.server";
import releases from "../config/release-contracts.json";
import { runRecoveryPass } from "./utils/case-refresh-recovery";
import { createTestContext } from "./utils/test-env";

vi.mock(
  "~/lib/services/molecular-tumor-board.server",
  async (importOriginal) => ({
    ...(await importOriginal<
      typeof import("~/lib/services/molecular-tumor-board.server")
    >()),
    getTumorBoardSources: vi.fn(async () => ({
      pathologyReport: {
        documentId: "pathology-fixture",
        documentInsightId: "pathology-insight",
        sourceJobId: "pathology-insight",
        extractedText: "pathology fixture",
      },
      genomicsReport: {
        documentId: "genomics-fixture",
        documentInsightId: "genomics-insight",
        sourceJobId: "genomics-insight",
        extractedText: "genomics fixture",
      },
    })),
  }),
);

describe("Case Refresh molecular tumor board dispatch", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };
  beforeEach(async ({ task }) => {
    context = await createTestContext({
      seed: false,
      maxBoundParameters: task.name.includes("D1 parameter limit")
        ? 100
        : undefined,
    });
    runtime.__CLOUDFLARE_ENV__ = context.env;
    const now = new Date();
    await context.db.insert(user).values({
      id: "mtb-dispatch-patient",
      name: "Fixture",
      email: "mtb-dispatch@example.com",
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(releaseSets).values({
      id: "mtb-dispatch-release",
      gitSha: "fixture",
      lockfileDigest: "fixture",
      migrationHighWaterMark: "0071",
      manifestDigest: "fixture",
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(releaseContracts).values({
      id: "mtb-dispatch-contract",
      releaseSetId: "mtb-dispatch-release",
      reportFamily: "molecular_tumor_board",
      model: "fixture",
      promptVersion: releases.families.molecular_tumor_board.promptVersion,
      schemaVersion: releases.families.molecular_tumor_board.schemaVersion,
      policyVersion: "fixture",
      requiresPdf: true,
      createdAt: now,
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  });

  async function refresh(forcedId?: string) {
    const id = forcedId ?? crypto.randomUUID();
    const now = new Date();
    await context.db.insert(patientContextSnapshots).values({
      id,
      patientId: "mtb-dispatch-patient",
      snapshotLevel: "patient",
      inputHash: id,
      documentCount: 2,
      summary: "fixture",
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    await context.db.insert(caseRefreshes).values({
      initializedRevision: 1,
      id,
      patientId: "mtb-dispatch-patient",
      trigger: "clinical_rework",
      actorKind: "system",
      billingOwnerId: "mtb-dispatch-patient",
      snapshotId: id,
      releaseSetId: "mtb-dispatch-release",
      policyVersion: "fixture",
      status: "planned",
      idempotencyKey: id,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(caseRefreshItems).values({
      id,
      refreshId: id,
      sequence: 0,
      workType: "molecular_tumor_board",
      admissionWeight: 4,
      status: "planned",
      createdAt: now,
      updatedAt: now,
    });
    return id;
  }

  it("requires review rather than marking unreadable evidence not applicable", async () => {
    const { getTumorBoardSources } = await import(
      "~/lib/services/molecular-tumor-board.server"
    );
    const { TumorBoardSourceUnavailable } = await import(
      "~/lib/services/tumor-board-source-text.server"
    );
    vi.mocked(getTumorBoardSources).mockRejectedValueOnce(
      new TumorBoardSourceUnavailable(),
    );
    const id = await refresh();
    await admitReadyCaseRefreshItems(context.env, id);
    expect(
      await context.db.query.caseRefreshItems.findFirst({
        where: eq(caseRefreshItems.id, id),
      }),
    ).toMatchObject({
      status: "review_required",
      terminalReason: "molecular_tumor_board_sources_unreadable",
    });
    expect(await context.db.select().from(aiTasks)).toEqual([]);
    const readReviews = () =>
      context.db.query.clinicalReviewTasks.findMany({
        where: eq(clinicalReviewTasks.refreshItemId, id),
      });
    expect(await readReviews()).toMatchObject([
      {
        status: "open",
        inputFingerprint: `mtb:${id}:generation:1`,
      },
    ]);
    // Simulate an older split commit missing its review task. Repair makes the
    // exact generation actionable again and replay cannot duplicate it.
    await context.db
      .delete(clinicalReviewTasks)
      .where(eq(clinicalReviewTasks.refreshItemId, id));
    await expect(
      reconcileMissingMtbReviews(context.db, new Date()),
    ).resolves.toBe(1);
    await expect(
      reconcileMissingMtbReviews(context.db, new Date()),
    ).resolves.toBe(0);
    expect(await readReviews()).toHaveLength(1);
  });

  it("loads all pinned narrative revisions above the D1 parameter limit", async () => {
    const id = await refresh();
    // One statement per fixture table keeps the synthetic batch independent
    // of D1's parameter ceiling. The late entry must never be truncated.
    context.sqlite.exec(`
      WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<130)
      INSERT INTO documents (id,patient_id,storage_key,checksum,content_type,size_bytes,status,uploaded_at,created_at,updated_at)
      SELECT 'source-'||x,'mtb-dispatch-patient','fixture/'||x,'checksum-'||x,'text/plain',1,'ready',unixepoch(),unixepoch(),unixepoch() FROM n;
      WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<131)
      INSERT INTO document_processing_jobs (id,document_id,patient_id,job_type,status,queued_at,updated_at)
      SELECT 'insight-'||x,'source-'||min(x,130),'mtb-dispatch-patient','extract','completed',unixepoch(),unixepoch() FROM n;
      WITH RECURSIVE n(x) AS (VALUES(1) UNION ALL SELECT x+1 FROM n WHERE x<131)
      INSERT INTO document_insights (job_id,document_id,patient_id,extracted_text,created_at,updated_at)
      SELECT 'insight-'||x,'source-'||min(x,130),'mtb-dispatch-patient','text-'||x,unixepoch(),unixepoch() FROM n;
    `);
    const refs = Array.from({ length: 131 }, (_, index) => {
      const n = index + 1;
      return {
        documentId: `source-${Math.min(n, 130)}`,
        documentInsightId: `insight-${n}`,
        sourceJobId: `insight-${n}`,
      };
    });
    await context.db
      .update(patientContextSnapshots)
      .set({ metadata: JSON.stringify({ sourceInsights: refs }) })
      .where(eq(patientContextSnapshots.id, id));
    const { loadSnapshotTumorBoardInputs } = await import(
      "~/lib/services/molecular-tumor-board-source-package.server"
    );
    const loaded = await loadSnapshotTumorBoardInputs("mtb-dispatch-patient", {
      snapshotId: id,
      snapshotHash: id,
    });
    expect(loaded.candidateDocs).toHaveLength(130);
    expect(loaded.insights.size).toBe(130);
    expect(loaded.insights.get("source-130")).toMatchObject({
      documentInsightId: "insight-130",
      extractedText: "text-130",
    });
  });

  it("dispatches a new refresh with identical documents after an earlier report completes", async () => {
    const first = await refresh();
    expect(await admitReadyCaseRefreshItems(context.env, first)).toMatchObject({
      admitted: 1,
    });
    const original = await context.db.query.caseRefreshItems.findFirst({
      where: eq(caseRefreshItems.id, first),
    });
    const jobId = original?.canonicalJobId;
    if (!jobId) throw new Error("missing first canonical job");
    const queuedTask = await context.db.query.aiTasks.findFirst({
      where: eq(aiTasks.id, jobId),
    });
    const queuedReport =
      await context.db.query.molecularTumorBoardReports.findFirst({
        where: eq(molecularTumorBoardReports.id, jobId),
      });
    const payload = JSON.parse(queuedTask?.payload ?? "{}");
    expect(payload).toMatchObject({
      promptVersion: 7,
      schemaVersion: 2,
      googleSearch: true,
      snapshotId: first,
      snapshotHash: first,
      sourcePackage: { inputHash: queuedReport?.inputHash },
    });
    expect(queuedTask?.idempotencyKey).not.toBe(queuedReport?.inputHash);
    expect(
      (
        await loadPinnedTumorBoardSources(
          context.env.R2,
          "mtb-dispatch-patient",
          payload,
          queuedReport?.inputHash ?? null,
        )
      ).pathologyReport?.documentInsightId,
    ).toBe("pathology-insight");

    await context.db
      .update(llmJobs)
      .set({ status: "completed" })
      .where(eq(llmJobs.id, jobId));
    await context.db
      .update(aiTasks)
      .set({ status: "completed" })
      .where(eq(aiTasks.id, jobId));
    await context.db
      .update(molecularTumorBoardReports)
      .set({ status: "completed", reportMarkdown: "fixture report" })
      .where(eq(molecularTumorBoardReports.id, jobId));

    const second = await refresh();
    expect(await admitReadyCaseRefreshItems(context.env, second)).toMatchObject(
      { admitted: 1 },
    );
    const replacement = await context.db.query.caseRefreshItems.findFirst({
      where: eq(caseRefreshItems.id, second),
    });
    expect(replacement).toMatchObject({ status: "queued", retryGeneration: 1 });
    expect(replacement?.canonicalJobId).not.toBe(jobId);
    expect(
      await context.db.query.aiTasks.findFirst({
        where: eq(aiTasks.id, jobId),
      }),
    ).toMatchObject({ status: "completed" });
    const reports = await context.db.select().from(molecularTumorBoardReports);
    expect(reports).toHaveLength(2);
    expect(reports[0]?.inputHash).toBe(reports[1]?.inputHash);
    await admitReadyCaseRefreshItems(context.env, second);
    expect(await context.db.select().from(aiTasks)).toHaveLength(2);
  });

  it("gives a failed execution's replacement its own owner identity", async () => {
    const id = await refresh();
    await admitReadyCaseRefreshItems(context.env, id);
    const original = await context.db.query.caseRefreshItems.findFirst({
      where: eq(caseRefreshItems.id, id),
    });
    const jobId = original?.canonicalJobId;
    if (!jobId) throw new Error("missing first canonical job");
    await context.db
      .update(llmJobs)
      .set({ status: "failed" })
      .where(eq(llmJobs.id, jobId));
    await context.db
      .update(aiTasks)
      .set({ status: "failed" })
      .where(eq(aiTasks.id, jobId));
    await context.db
      .update(caseRefreshItems)
      .set({
        status: "retrying",
        canonicalJobId: null,
        retryGeneration: 2,
      })
      .where(eq(caseRefreshItems.id, id));
    expect(await admitReadyCaseRefreshItems(context.env, id)).toMatchObject({
      admitted: 1,
    });
    const replacement = await context.db.query.caseRefreshItems.findFirst({
      where: eq(caseRefreshItems.id, id),
    });
    expect(replacement?.canonicalJobId).not.toBe(jobId);
    expect(
      await context.db.query.aiTasks.findFirst({
        where: eq(aiTasks.id, jobId),
      }),
    ).toMatchObject({ status: "failed" });
    expect(await context.db.select().from(aiTasks)).toHaveLength(2);
  });

  it("reports progress instead of planning when completed siblings wait on capacity", async () => {
    const id = await refresh();
    const env = { ...context.env, CASE_REFRESH_CAPACITY_MTB: "1" };
    await admitReadyCaseRefreshItems(env, id);
    expect(
      await context.db.query.caseRefreshes.findFirst({
        where: eq(caseRefreshes.id, id),
      }),
    ).toMatchObject({ status: "planned" });
    const now = new Date();
    await context.db.insert(caseRefreshItems).values({
      id: crypto.randomUUID(),
      refreshId: id,
      sequence: 1,
      workType: "second_opinion",
      admissionWeight: 3,
      status: "completed",
      createdAt: now,
      updatedAt: now,
      completedAt: now,
    });
    expect(await admitReadyCaseRefreshItems(env, id)).toMatchObject({
      capacityBlocked: 1,
    });
    expect(
      await context.db.query.caseRefreshes.findFirst({
        where: eq(caseRefreshes.id, id),
      }),
    ).toMatchObject({ status: "running" });
  });

  async function paidRefresh() {
    const id = await refresh();
    const payment = await processJobPayment(
      "mtb-dispatch-patient",
      "patient",
      id,
      "molecular_tumor_board",
    );
    if (!payment.paymentRecordId) throw new Error("missing payment");
    await context.db
      .update(caseRefreshItems)
      .set({ paymentRecordId: payment.paymentRecordId })
      .where(eq(caseRefreshItems.id, id));
    return id;
  }

  it("replays source recovery for unchanged documents without a second reservation or an empty completion", async () => {
    const { getTumorBoardSources } = await import(
      "~/lib/services/molecular-tumor-board.server"
    );
    const { TumorBoardSourceUnavailable } = await import(
      "~/lib/services/tumor-board-source-text.server"
    );
    vi.mocked(getTumorBoardSources).mockRejectedValueOnce(
      new TumorBoardSourceUnavailable(),
    );
    const id = await paidRefresh();
    await admitReadyCaseRefreshItems(context.env, id);
    const { db } = context;
    const task = await db.query.clinicalReviewTasks.findFirst();
    if (!task) throw Error("missing review");
    const patientId = "mtb-dispatch-patient";
    const { issue } = await getPatientActionDetails(
      patientId,
      patientId,
      `review:${task.id}`,
    );
    expect(issue).toMatchObject({
      kind: "dependency",
      affectedWork: ["molecular_tumor_board"],
    });
    const resolve = () =>
      resolvePatientAction({
        patientId,
        actorId: patientId,
        issueId: issue.id,
        sourceFingerprint: issue.fingerprint,
        expectedRevision: issue.revision,
        idempotencyKey: "source-available",
        decision: { type: "regenerate", reason: "sources available" },
      });
    const send = vi
      .spyOn(context.queues.caseRefresh, "send")
      .mockRejectedValueOnce(Error("lost delivery"));
    await expect(resolve()).resolves.toMatchObject({ state: "saved_pending" });
    send.mockRestore();
    await expect(resolve()).resolves.toMatchObject({ state: "resuming" });
    expect(await db.query.caseRefreshItems.findFirst()).toMatchObject({
      retryGeneration: 2,
      status: "retrying",
    });
    expect(await db.query.clinicalReviewTasks.findFirst()).toMatchObject({
      status: "open",
    });
    expect(await db.query.caseRefreshes.findFirst()).toMatchObject({
      status: "planned",
    });
    expect(context.queues.caseRefresh.drain()).toMatchObject([
      { type: "refresh_requested", refreshId: id },
    ]);
    await admitReadyCaseRefreshItems(context.env, id);
    await admitReadyCaseRefreshItems(context.env, id);
    expect(await resumePatientResolutionCommands()).toBe(1);
    await expect(resolve()).resolves.toMatchObject({ state: "resuming" });
    expect(await db.query.clinicalReviewTasks.findFirst()).toMatchObject({
      status: "resolved",
    });
    expect(await db.query.caseRefreshItems.findFirst()).toMatchObject({
      retryGeneration: 2,
      status: "queued",
      canonicalJobId: expect.any(String),
    });
    expect(await db.select().from(llmJobs)).toMatchObject([
      { idempotencyKey: `case-refresh-item:${id}:generation:2` },
    ]);
    expect(await db.query.jobPaymentRecords.findMany()).toMatchObject([
      { paymentStatus: "free_trial" },
    ]);
    expect(context.queues.molecularTumorBoard.drain()).toHaveLength(1);
  });

  it("does not advance the generation or refund if registration already committed", async () => {
    const id = await paidRefresh();
    const definition = getWorkloadDefinition("molecular_tumor_board");
    const original = definition.dispatch;
    vi.spyOn(definition, "dispatch").mockImplementationOnce(async (input) => {
      await original(input);
      throw new Error("dispatch receipt lost");
    });
    await admitReadyCaseRefreshItems(context.env, id);
    await admitReadyCaseRefreshItems(context.env, id);
    const [canonical] = await context.db.select().from(llmJobs);
    expect(canonical?.id).toBeTruthy();
    expect(await context.db.query.caseRefreshItems.findFirst()).toMatchObject({
      canonicalJobId: canonical?.id,
      status: "queued",
      retryGeneration: 1,
      dispatchFailures: 0,
    });
    expect(await context.db.select().from(llmJobs)).toHaveLength(1);
    expect(
      (await context.db.query.jobPaymentRecords.findFirst())?.paymentStatus,
    ).toBe("free_trial");
  });

  it("settles a never-dispatched reservation exactly once after three attempts", async () => {
    const id = await paidRefresh();
    vi.spyOn(
      getWorkloadDefinition("molecular_tumor_board"),
      "dispatch",
    ).mockRejectedValue(new Error("queue unavailable"));
    for (let count = 0; count < 3; count++)
      await admitReadyCaseRefreshItems(context.env, id);
    await settleStoppedCaseWork(context.db);
    expect(await context.db.query.caseRefreshItems.findFirst()).toMatchObject({
      status: "failed",
      retryGeneration: 1,
      dispatchFailures: 3,
      canonicalJobId: null,
      terminalReason: "dispatch_exhausted",
    });
    expect(
      await context.db.query.analysisAdmissionReservations.findFirst(),
    ).toMatchObject({ state: "released" });
    expect(await context.db.query.jobPaymentRecords.findFirst()).toMatchObject({
      paymentStatus: "refunded",
    });
    expect(
      await context.db
        .select()
        .from(creditTransactions)
        .where(eq(creditTransactions.type, "refund")),
    ).toHaveLength(1);
  });

  it.each(["cancel", "exclude"] as const)(
    "releases undispatched credit on operator %s and fences late registration",
    async (action) => {
      const id = await paidRefresh();
      const now = new Date();
      await context.db.insert(user).values({
        id: "fixture-admin",
        name: "Admin",
        email: "admin@example.test",
        emailVerified: true,
        role: "admin",
        createdAt: now,
        updatedAt: now,
      });
      await operateCaseRefresh({
        actorId: "fixture-admin",
        action,
        refreshId: id,
        expectedRevision: 1,
        reason: "stop",
      });
      await settleStoppedCaseWork(context.db);
      expect(
        await context.db.query.jobPaymentRecords.findFirst(),
      ).toMatchObject({ paymentStatus: "refunded" });
      expect(
        await context.db
          .select()
          .from(creditTransactions)
          .where(eq(creditTransactions.type, "refund")),
      ).toHaveLength(1);
      await expect(
        context.db
          .insert(llmJobs)
          .values({
            id: crypto.randomUUID(),
            worker: "molecular-tumor-board",
            jobType: "molecular_tumor_board",
            patientId: "mtb-dispatch-patient",
            refreshItemId: id,
            idempotencyKey: `case-refresh-item:${id}`,
            status: "queued",
            queuedAt: now,
            availableAt: now,
            createdAt: now,
            updatedAt: now,
          })
          .run(),
      ).rejects.toThrow();
      expect(await context.db.select().from(llmJobs)).toHaveLength(0);
    },
  );

  it.each(["molecular_tumor_board_reports", "llm_jobs"])(
    "resumes an interrupted %s insert without legacy rediscovery",
    async (table) => {
      const id = await paidRefresh();
      await context.env.DB.exec(`CREATE TRIGGER simulated_stop BEFORE INSERT ON ${table}
      BEGIN SELECT RAISE(ABORT, 'interrupted'); END;`);
      await admitReadyCaseRefreshItems(context.env, id);
      await context.env.DB.exec("DROP TRIGGER simulated_stop;");
      const [partial] = await context.db.select().from(aiTasks);
      expect(partial?.id).toBeTruthy();
      expect(await context.db.select().from(llmJobs)).toHaveLength(0);
      expect(
        await sweepStuckMolecularTumorBoardTasks(
          context.db,
          context.queues.molecularTumorBoard,
          {
            nowMs: Date.now() + 60 * 60_000,
          },
        ),
      ).toEqual({ requeued: 0, markedFailed: 0 });
      expect(context.queues.molecularTumorBoard.drain()).toHaveLength(0);
      await admitReadyCaseRefreshItems(context.env, id);
      expect(await context.db.query.caseRefreshItems.findFirst()).toMatchObject(
        { status: "queued", retryGeneration: 1, canonicalJobId: partial?.id },
      );
      expect(await context.db.select().from(llmJobs)).toHaveLength(1);
      expect(await context.db.select().from(aiTasks)).toHaveLength(1);
      expect(
        await context.db.select().from(molecularTumorBoardReports),
      ).toHaveLength(1);
      expect(context.queues.molecularTumorBoard.drain()).toHaveLength(1);
    },
  );

  it.each(["cancel", "exclude", "exhaust"] as const)(
    "retires the matching owner on %s, releases capacity and allows a new start",
    async (action) => {
      const id = await paidRefresh();
      if (action === "exhaust") {
        await context.env.DB.exec(
          "CREATE TRIGGER missing_registration BEFORE INSERT ON llm_jobs BEGIN SELECT RAISE(ABORT,'simulated'); END;",
        );
        for (let i = 0; i < 3; i++)
          await admitReadyCaseRefreshItems(context.env, id);
        await context.env.DB.exec("DROP TRIGGER missing_registration;");
        expect(await context.db.select().from(llmJobs)).toHaveLength(0);
      } else {
        await admitReadyCaseRefreshItems(context.env, id);
        const now = new Date();
        await context.db.insert(user).values({
          id: "operator",
          email: "operator@example.test",
          name: "Operator",
          role: "admin",
          emailVerified: true,
          createdAt: now,
          updatedAt: now,
        });
        const parent = await context.db.query.caseRefreshes.findFirst();
        if (!parent) throw new Error("missing parent");
        await operateCaseRefresh({
          actorId: "operator",
          action,
          refreshId: id,
          expectedRevision: parent.revision,
          reason: "stop fixture",
        });
        expect(await context.db.query.llmJobs.findFirst()).toMatchObject({
          status: "canceled",
        });
      }
      await settleStoppedCaseWork(context.db);
      const tasks = await listMolecularTumorBoardTasks("mtb-dispatch-patient");
      expect(tasks).toMatchObject([
        { status: "failed", lastError: "case_refresh_stopped" },
      ]);
      expect(
        await context.db.query.molecularTumorBoardReports.findFirst(),
      ).toMatchObject({ status: "failed", lastError: "case_refresh_stopped" });
      expect(
        await context.db.query.analysisAdmissionReservations.findFirst(),
      ).toMatchObject({ state: "released" });
      expect(
        await context.db
          .select()
          .from(creditTransactions)
          .where(eq(creditTransactions.type, "refund")),
      ).toHaveLength(1);
      const next = await refresh();
      expect(await admitReadyCaseRefreshItems(context.env, next)).toMatchObject(
        { admitted: 1 },
      );
      expect(
        (await listMolecularTumorBoardTasks("mtb-dispatch-patient")).filter(
          (t) => t.status === "queued",
        ),
      ).toHaveLength(1);
    },
  );

  it("reaches a ready result behind 100 pending PDFs without touching settled partials", async () => {
    const now = new Date();
    const dormant = await refresh("settled-partial");
    await context.db
      .update(caseRefreshItems)
      .set({ status: "failed" })
      .where(eq(caseRefreshItems.id, dormant));
    await context.db
      .update(caseRefreshes)
      .set({ status: "partial" })
      .where(eq(caseRefreshes.id, dormant));
    const original = await context.db.query.caseRefreshes.findFirst({
      where: eq(caseRefreshes.id, dormant),
    });
    for (let index = 0; index <= 100; index++) {
      const id = await refresh(`fixture-pdf-${String(index).padStart(3, "0")}`);
      await context.db.insert(llmJobs).values({
        id,
        worker: "molecular-tumor-board",
        jobType: "molecular_tumor_board",
        patientId: "mtb-dispatch-patient",
        refreshItemId: id,
        status: "completed",
        releaseSetId: "mtb-dispatch-release",
        policyVersion: "fixture",
        promptVersion: releases.families.molecular_tumor_board.promptVersion,
        schemaVersion: releases.families.molecular_tumor_board.schemaVersion,
        resultRef: id,
        queuedAt: now,
        availableAt: now,
        completedAt: now,
        updatedAt: now,
        createdAt: now,
      });
      await context.db.insert(molecularTumorBoardReports).values({
        id,
        patientId: "mtb-dispatch-patient",
        pathologyDocumentId: "p",
        genomicsDocumentId: "g",
        inputHash: id,
        status: "completed",
        agent: "fixture",
        reportMarkdown: "fixture report",
        pdfKey: index === 100 ? "fixture.pdf" : null,
        createdAt: now,
        updatedAt: now,
      });
      await context.db
        .update(caseRefreshItems)
        .set({ status: "queued", canonicalJobId: id })
        .where(eq(caseRefreshItems.id, id));
    }
    const stopped = await paidRefresh();
    await context.db
      .update(caseRefreshItems)
      .set({ status: "canceled" })
      .where(eq(caseRefreshItems.id, stopped));
    await context.db
      .update(caseRefreshes)
      .set({ status: "canceled" })
      .where(eq(caseRefreshes.id, stopped));
    await context.db.insert(user).values({
      id: "dirty-fixture",
      name: "Dirty Fixture",
      email: "dirty@example.test",
      role: "patient",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientProfiles).values({
      patientId: "dirty-fixture",
      primaryDiagnosis: "Synthetic",
      createdAt: now,
      updatedAt: now,
    });
    const meter = vi.spyOn(context.env.DB, "prepare");
    const lanes = new Map<string, number[]>();
    const pass = await runRecoveryPass(context.env, now, (lane) => {
      const costs = lanes.get(lane) ?? [];
      costs.push(meter.mock.calls.length);
      lanes.set(lane, costs);
      meter.mockClear();
    });
    meter.mockRestore();
    expect(pass.terminalJobs).toBe(100);
    expect(lanes.get("terminal")).toHaveLength(100);
    expect(lanes.get("active")).toHaveLength(50);
    expect(lanes.get("stopped")).toHaveLength(1);
    expect(lanes.get("dirty")).toHaveLength(1);
    expect(Math.max(...(lanes.get("cron") ?? []))).toBeLessThan(50);
    expect(Math.max(...Array.from(lanes.values()).flat())).toBeLessThan(100);
    expect(await context.db.query.jobPaymentRecords.findFirst()).toMatchObject({
      paymentStatus: "refunded",
    });
    expect(
      await context.db.query.patientSnapshotHeads.findFirst({
        where: eq(patientSnapshotHeads.patientId, "dirty-fixture"),
      }),
    ).toMatchObject({ dirty: false, snapshotId: expect.any(String) });
    const ready = eq(caseRefreshItems.id, "fixture-pdf-100");
    expect(
      await context.db.query.caseRefreshItems.findFirst({ where: ready }),
    ).toMatchObject({ status: "queued" });
    await runRecoveryPass(context.env, new Date(now.getTime() + 60_000));
    expect(
      await context.db.query.caseRefreshItems.findFirst({ where: ready }),
    ).toMatchObject({ status: "completed" });
    expect(
      await context.db.query.caseRefreshItems.findFirst({
        where: eq(caseRefreshItems.id, "fixture-pdf-000"),
      }),
    ).toMatchObject({ status: "retrying", failureCode: "pdf_pending" });
    expect(
      await context.db.query.caseRefreshes.findFirst({
        where: eq(caseRefreshes.id, dormant),
      }),
    ).toEqual(original);
  }, 30000);
});
