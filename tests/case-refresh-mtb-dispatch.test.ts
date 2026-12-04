import { admitReadyCaseRefreshItems } from "@workers/case-refresh/orchestrator";
import { loadPinnedTumorBoardSources } from "@workers/molecular-tumor-board/sources";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  aiTasks,
  caseRefreshes,
  caseRefreshItems,
  llmJobs,
  molecularTumorBoardReports,
  patientContextSnapshots,
  releaseContracts,
  releaseSets,
  user,
} from "~/lib/database/schema";
import releases from "../config/release-contracts.json";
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
  beforeEach(async () => {
    context = await createTestContext({ seed: false });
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
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  });

  async function refresh() {
    const id = crypto.randomUUID();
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
});
