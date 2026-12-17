import {
  admitReadyCaseRefreshItems,
  processCaseRefreshMessage,
} from "@workers/case-refresh/orchestrator";
import { planReleaseRefreshes } from "@workers/case-refresh/release-refresh";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getActiveReleaseSet,
  REQUIRED_RELEASE_WORKERS,
} from "~/lib/case-refresh/release";
import { CASE_REFRESH_WORK_TYPES } from "~/lib/case-refresh/types";
import {
  caseRefreshes,
  caseRefreshItems,
  guidelineJobs,
  jobPaymentRecords,
  llmJobs,
  patientAnalysisState,
  patientContextSnapshots,
  releaseActivations,
  releaseContracts,
  releaseRefreshRepairs,
  releaseSetEvents,
  releaseSetMembers,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { serializePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import {
  getPatientAnalysisState,
  requestCaseRefresh,
  resumeCaseRefreshPlanning,
} from "~/lib/services/case-refresh.server";
import {
  getCaseRefreshOperations,
  operateCaseRefresh,
} from "~/lib/services/case-refresh-operations.server";
import { activateReleaseSet } from "~/lib/services/case-refresh-release.server";
import { createTestContext } from "./utils/test-env";

const patientId = "admin_user_default";
const now = new Date();
let context: Awaited<ReturnType<typeof createTestContext>>;
const runtime = globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env };

async function seedRelease(
  id: string,
  status: "active" | "prepared",
  version: number,
) {
  const { db } = context;
  await db.insert(releaseSets).values({
    id,
    gitSha: id,
    status,
    manifestDigest: id,
    manifestSignature: "signed-fixture",
    lockfileDigest: "fixture",
    migrationHighWaterMark: "0099",
    createdAt: now,
    updatedAt: now,
  });
  await db.insert(releaseContracts).values(
    CASE_REFRESH_WORK_TYPES.map((reportFamily) => ({
      id: `${id}:${reportFamily}`,
      releaseSetId: id,
      reportFamily,
      model: "test",
      promptVersion: version,
      schemaVersion: 2,
      policyVersion: "policy",
      createdAt: now,
    })),
  );
  await db.insert(releaseSetMembers).values(
    REQUIRED_RELEASE_WORKERS.map((workerName) => ({
      id: `${id}:${workerName}`,
      releaseSetId: id,
      workerName,
      workerVersionId: "worker-version",
      wranglerConfigDigest: "digest",
      status: "verified" as const,
      createdAt: now,
      updatedAt: now,
    })),
  );
}
function activate(
  id: string,
  previous: string | null,
  revision: number,
  activationScope: "future_runs_only" | "refresh_existing" = "future_runs_only",
) {
  return activateReleaseSet({
    actorId: patientId,
    expectedActiveReleaseSetId: previous,
    expectedRevision: revision,
    releaseSetId: id,
    activationScope,
    reason: "Synthetic cutover",
  });
}

describe("future-runs-only clinical activation", () => {
  beforeEach(async () => {
    context = await createTestContext();
    runtime.__CLOUDFLARE_ENV__ = context.env;
    await seedRelease("old-release", "active", 3);
    await seedRelease("new-release", "prepared", 4);
    await context.db.insert(patientContextSnapshots).values({
      id: "current-snapshot",
      patientId,
      inputHash: "hash",
      schemaVersion: 2,
      snapshotLevel: "patient",
      summary: "Synthetic snapshot",
      documentCount: 1,
      metadata: serializePatientSnapshotMetadata({
        sourceInsights: [],
        condition: {
          label: "Synthetic condition",
          source: "profile",
          selectionRule: "explicit_profile",
          resolverVersion: 3,
          conditionFingerprint: "a".repeat(64),
          sourceDocumentIds: [],
          sourceJobIds: [],
        },
      }),
      generatedAt: now,
      createdAt: now,
      lastAccessedAt: now,
    });
    await context.db.insert(patientAnalysisState).values([
      {
        id: "saved",
        patientId,
        reportFamily: "second_opinion",
        snapshotId: "current-snapshot",
        releaseSetId: "old-release",
        currentness: "current",
        artifactId: "historical-opinion",
        revision: 5,
        updatedAt: now,
      },
      {
        id: "old-backlog",
        patientId,
        reportFamily: "trial_candidate_assessment",
        snapshotId: "current-snapshot",
        releaseSetId: "old-release",
        currentness: "stale",
        reasonCode: "release_contract_changed",
        artifactId: "historical-trials",
        revision: 7,
        updatedAt: now,
      },
    ]);
  });
  afterEach(() => {
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("preserves saved reports and suppresses cron, duplicate and delayed release events while the next request gets prompt 4", async () => {
    const { db, env } = context;
    const before = await db.select().from(patientAnalysisState);
    await activate("new-release", null, 0);
    expect(await getActiveReleaseSet(db)).toMatchObject({
      release: { id: "new-release" },
      scope: "future_runs_only",
    });
    expect(await db.select().from(releaseSetEvents)).toEqual([
      expect.objectContaining({
        revision: 1,
        activationScope: "future_runs_only",
      }),
    ]);
    expect(context.queues.caseRefresh.drain()).toEqual([]);
    expect(await planReleaseRefreshes(env)).toBe(0);
    for (const releaseSetId of ["old-release", "new-release", "new-release"]) {
      await processCaseRefreshMessage(env, {
        version: 1,
        type: "release_activated",
        eventId: crypto.randomUUID(),
        releaseSetId,
        previousReleaseSetId: null,
        occurredAt: Date.now(),
      });
    }
    expect(await db.select().from(patientAnalysisState)).toEqual(before);
    expect(await db.select().from(caseRefreshes)).toEqual([]);
    expect(await db.select().from(jobPaymentRecords)).toEqual([]);
    expect((await getPatientAnalysisState(patientId)).families).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          artifactId: "historical-opinion",
          currentness: "current",
          releaseSetId: "old-release",
        }),
        expect.objectContaining({
          artifactId: "historical-trials",
          currentness: "stale",
          reasonCode: "release_contract_changed",
        }),
      ]),
    );
    const receipt = await requestCaseRefresh({
      patientId,
      actorId: patientId,
      billingOwnerId: patientId,
      trigger: "operator",
      requestedFamilies: ["second_opinion", "trial_candidate_assessment"],
      idempotencyKey: "new-request",
    });
    expect(receipt.releaseSetId).toBe("new-release");
    await admitReadyCaseRefreshItems(env, receipt.refreshId);
    const jobs = await db
      .select()
      .from(llmJobs)
      .where(eq(llmJobs.releaseSetId, "new-release"));
    expect(jobs.map((j) => [j.worker, j.promptVersion]).sort()).toEqual([
      ["second-opinion", 4],
      ["trial-matcher", 4],
    ]);
  });

  it("lets an owned in-flight result publish under its pinned version after two future-only cutovers", async () => {
    const { db, env } = context;
    const command = {
      patientId,
      actorId: patientId,
      billingOwnerId: patientId,
      trigger: "operator" as const,
      requestedFamilies: ["guideline_recommendation" as const],
      idempotencyKey: "in-flight",
    };
    const receipt = await requestCaseRefresh(command);
    await admitReadyCaseRefreshItems(env, receipt.refreshId);
    const item = await db.query.caseRefreshItems.findFirst({
      where: eq(caseRefreshItems.refreshId, receipt.refreshId),
    });
    if (!item?.canonicalJobId) throw new Error("Missing synthetic job");
    const jobId = item.canonicalJobId;
    await activate("new-release", null, 0);
    await seedRelease("third-release", "prepared", 5);
    await activate("third-release", "new-release", 1);
    expect((await requestCaseRefresh(command)).refreshId).toBe(
      receipt.refreshId,
    );
    await db
      .update(guidelineJobs)
      .set({
        status: "completed",
        resultId: "old-result",
        result: JSON.stringify({ recommendations: [{ id: "test-guideline" }] }),
      })
      .where(eq(guidelineJobs.id, jobId));
    await db
      .update(llmJobs)
      .set({
        status: "completed",
        resultRef: "old-result",
        completedAt: now,
        updatedAt: now,
      })
      .where(eq(llmJobs.id, jobId));
    await processCaseRefreshMessage(env, {
      version: 2,
      type: "canonical_job_transition",
      eventId: crypto.randomUUID(),
      refreshItemId: item.id,
      canonicalJobId: jobId,
      state: "completed",
      resultArtifactId: "old-result",
      occurredAt: Date.now(),
    });
    expect((await getPatientAnalysisState(patientId)).families).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          reportFamily: "guideline_recommendation",
          releaseSetId: "old-release",
          artifactId: "old-result",
          currentness: "current",
          refreshItemId: item.id,
        }),
      ]),
    );
    await activate("new-release", "third-release", 2, "refresh_existing");
    expect(
      (await getPatientAnalysisState(patientId)).families.every(
        (f) => f.currentness === "stale",
      ),
    ).toBe(true);
    expect(
      await db
        .select()
        .from(releaseSets)
        .where(eq(releaseSets.retainsExistingResults, true)),
    ).toEqual([]);
  });

  it("keeps the losing concurrent activation from applying any side effects", async () => {
    const { db } = context;
    const results = await Promise.allSettled([
      activate("new-release", null, 0),
      activate("new-release", null, 0),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.find((r) => r.status === "rejected")).toMatchObject({
      reason: { status: 409 },
    });
    expect(await db.select().from(releaseSetEvents)).toHaveLength(1);
    expect(await db.select().from(releaseActivations)).toEqual([
      expect.objectContaining({ revision: 1 }),
    ]);
  });
  it("protects a newer run from delayed old planning and still detects a newer snapshot", async () => {
    const { db } = context;
    const command = {
      patientId,
      actorId: patientId,
      billingOwnerId: patientId,
      trigger: "operator" as const,
      requestedFamilies: ["guideline_recommendation" as const],
    };
    const oldRun = await requestCaseRefresh({
      ...command,
      idempotencyKey: "old-plan",
    });
    await activate("new-release", null, 0);
    const newRun = await requestCaseRefresh({
      ...command,
      idempotencyKey: "new-plan",
    });
    await db
      .update(caseRefreshItems)
      .set({ initializedAt: null })
      .where(eq(caseRefreshItems.refreshId, oldRun.refreshId));
    await db
      .update(caseRefreshes)
      .set({ initializedRevision: 0 })
      .where(eq(caseRefreshes.id, oldRun.refreshId));
    await resumeCaseRefreshPlanning(oldRun.refreshId);
    const state = await getPatientAnalysisState(patientId);
    expect(
      state.families.find((f) => f.reportFamily === "guideline_recommendation"),
    ).toMatchObject({
      releaseSetId: "new-release",
      refreshId: newRun.refreshId,
    });
    const snapshot = await db.query.patientContextSnapshots.findFirst({
      where: eq(patientContextSnapshots.id, "current-snapshot"),
    });
    if (!snapshot) throw new Error("Missing synthetic snapshot");
    await db.insert(patientContextSnapshots).values({
      ...snapshot,
      id: "next-snapshot",
      inputHash: "next-hash",
      generatedAt: new Date(now.getTime() + 60_000),
    });
    expect(
      (await getPatientAnalysisState(patientId)).families.find(
        (f) => f.reportFamily === "second_opinion",
      ),
    ).toMatchObject({
      artifactId: "historical-opinion",
      currentness: "stale",
      reasonCode: "patient_snapshot_changed",
    });
  });

  it("preserves an excluded report and refreshes its eligible sibling exactly once", async () => {
    const { db, env } = context;
    await db
      .update(patientAnalysisState)
      .set({ currentness: "excluded", reasonCode: "historical_only" })
      .where(eq(patientAnalysisState.id, "old-backlog"));
    const excluded = () =>
      db.query.patientAnalysisState.findFirst({
        where: eq(patientAnalysisState.id, "old-backlog"),
      });
    const before = await excluded();
    await activate("new-release", null, 0, "refresh_existing");
    expect(await excluded()).toEqual(before);
    expect(await planReleaseRefreshes(env)).toBe(1);
    expect(await planReleaseRefreshes(env)).toBe(0);
    const run = await db.query.caseRefreshes.findFirst();
    if (!run) throw new Error("missing sibling refresh");
    await admitReadyCaseRefreshItems(env, run.id);
    await admitReadyCaseRefreshItems(env, run.id);
    expect(await excluded()).toEqual(before);
    expect(await db.select().from(caseRefreshItems)).toMatchObject([
      { workType: "second_opinion", status: "queued" },
    ]);
    expect(await db.select().from(llmJobs)).toHaveLength(1);
  });

  it("does not reopen an excluded prerequisite or dispatch a newly excluded selected item", async () => {
    const { db, env } = context;
    await db.insert(patientAnalysisState).values([
      {
        id: "recommendation",
        patientId,
        reportFamily: "guideline_recommendation",
        currentness: "excluded",
        reasonCode: "user_excluded",
        artifactId: "rec-old",
        updatedAt: now,
      },
      {
        id: "analysis",
        patientId,
        reportFamily: "guideline_analysis",
        currentness: "current",
        artifactId: "analysis-old",
        updatedAt: now,
      },
    ]);
    await activate("new-release", null, 0, "refresh_existing");
    expect(await planReleaseRefreshes(env)).toBe(1);
    const run = await db.query.caseRefreshes.findFirst();
    if (!run) throw new Error("missing refresh");
    expect(
      (await db.select().from(caseRefreshItems)).map((i) => i.workType).sort(),
    ).toEqual(["second_opinion", "trial_candidate_assessment"]);
    await db
      .update(patientAnalysisState)
      .set({ currentness: "excluded", reasonCode: "user_excluded" })
      .where(eq(patientAnalysisState.id, "old-backlog"));
    await admitReadyCaseRefreshItems(env, run.id);
    expect((await db.select().from(llmJobs)).map((j) => j.worker)).toEqual([
      "second-opinion",
    ]);
    expect(
      await db.query.caseRefreshItems.findFirst({
        where: eq(caseRefreshItems.workType, "trial_candidate_assessment"),
      }),
    ).toMatchObject({ status: "excluded" });
    expect(
      await db.query.patientAnalysisState.findFirst({
        where: eq(patientAnalysisState.id, "old-backlog"),
      }),
    ).toMatchObject({
      currentness: "excluded",
      artifactId: "historical-trials",
    });
    expect(await planReleaseRefreshes(env)).toBe(0);
  });

  it.each([false, true])(
    "uses fresh rollback work (changed snapshot: %s) and fences old publication",
    async (changed) => {
      const { db, env } = context;
      await activate("new-release", null, 0, "refresh_existing");
      expect(await planReleaseRefreshes(env)).toBe(1);
      const old = await db.query.caseRefreshes.findFirst();
      if (!old) throw new Error("missing first activation");
      if (changed) {
        const prior = await db.query.patientContextSnapshots.findFirst({
          where: eq(patientContextSnapshots.id, "current-snapshot"),
        });
        if (!prior) throw new Error("missing fixture snapshot");
        await db.insert(patientContextSnapshots).values({
          ...prior,
          id: "newer-snapshot",
          inputHash: "newer-hash",
          generatedAt: new Date(now.getTime() + 60_000),
        });
        await db
          .update(caseRefreshes)
          .set({ status: "completed", completedAt: now })
          .where(eq(caseRefreshes.id, old.id));
      }
      await activate("old-release", "new-release", 1, "refresh_existing");
      await activate("new-release", "old-release", 2, "refresh_existing");
      // Even if an old writer still has the item ID it cannot reselect it.
      await db
        .update(patientAnalysisState)
        .set({ currentness: "current", refreshId: old.id })
        .where(eq(patientAnalysisState.id, "saved"));
      expect(
        await db.query.patientAnalysisState.findFirst({
          where: eq(patientAnalysisState.id, "saved"),
        }),
      ).toMatchObject({ currentness: "stale", refreshId: null });
      expect(await planReleaseRefreshes(env)).toBe(1);
      expect(await planReleaseRefreshes(env)).toBe(0);
      const next = await db.query.caseRefreshes.findFirst({
        where: eq(caseRefreshes.activationRevision, 3),
      });
      expect(next).toMatchObject({
        snapshotId: changed ? "newer-snapshot" : "current-snapshot",
        releaseSetId: "new-release",
      });
      expect(next?.id).not.toBe(old.id);
      expect(
        await db.query.patientAnalysisState.findFirst({
          where: eq(patientAnalysisState.id, "saved"),
        }),
      ).toMatchObject({ currentness: "refreshing", refreshId: next?.id });
      await expect(
        requestCaseRefresh({
          patientId,
          actorId: null,
          billingOwnerId: patientId,
          trigger: "release_change",
          activationRevision: 1,
          idempotencyKey: "delayed",
          releaseSetId: "new-release",
        }),
      ).rejects.toThrow("case_refresh_activation_changed");
    },
  );

  it.each([1, 2])(
    "isolates an absent snapshot across a release repair page of %s",
    async (limit) => {
      const { db, env } = context;
      const invalid = "000-no-snapshot";
      await db.insert(user).values({
        id: invalid,
        name: "Unknown snapshot",
        email: "missing@example.test",
        role: "patient",
        emailVerified: false,
        createdAt: now,
        updatedAt: now,
      });
      await db.insert(patientAnalysisState).values({
        id: "bad",
        patientId: invalid,
        reportFamily: "second_opinion",
        currentness: "current",
        artifactId: "unrepairable",
        updatedAt: now,
      });
      await activate("new-release", null, 0, "refresh_existing");
      expect(await planReleaseRefreshes(env, undefined, limit, now)).toBe(
        limit - 1,
      );
      const at = (seconds: number) => new Date(now.getTime() + seconds * 1000);
      expect(await planReleaseRefreshes(env, undefined, limit, at(1))).toBe(
        2 - limit,
      );
      expect(await db.query.caseRefreshes.findFirst()).toMatchObject({
        patientId,
        activationRevision: 1,
      });
      const quarantine = () =>
        db.query.releaseRefreshRepairs.findFirst({
          where: eq(releaseRefreshRepairs.patientId, invalid),
        });
      expect(await quarantine()).toMatchObject({ attempts: 1 });
      expect(await planReleaseRefreshes(env, undefined, limit, at(60))).toBe(0);
      expect(await planReleaseRefreshes(env, undefined, limit, at(120))).toBe(
        0,
      );
      expect(await quarantine()).toMatchObject({ attempts: 2 });
    },
  );

  it("applies the same operator transition policy in the console and the write CAS", async () => {
    const { db, env } = context;
    expect(await planReleaseRefreshes(env)).toBe(1);
    const first = await db.query.caseRefreshes.findFirst();
    if (!first) throw new Error("missing refresh");
    const run = (
      action: "pause" | "resume" | "cancel" | "exclude",
      expectedRevision = first.revision,
    ) =>
      operateCaseRefresh({
        action,
        actorId: patientId,
        refreshId: first.id,
        reason: "fixture",
        expectedRevision,
      });
    await expect(run("resume")).rejects.toMatchObject({ status: 409 });
    const paused = await run("pause");
    await expect(run("pause", paused.revision)).rejects.toMatchObject({
      status: 409,
    });
    await expect(run("cancel")).rejects.toMatchObject({ status: 409 });
    expect(
      (await getCaseRefreshOperations()).refreshes[0]?.allowedActions,
    ).toEqual(["resume", "cancel", "exclude"]);
    const resumed = await run("resume", paused.revision);
    for (const status of [
      "completed",
      "failed",
      "partial",
      "excluded",
      "canceled",
    ] as const) {
      await db
        .update(caseRefreshes)
        .set({ status, completedAt: now })
        .where(eq(caseRefreshes.id, first.id));
      const before = await db.query.caseRefreshes.findFirst();
      for (const action of ["pause", "resume", "cancel", "exclude"] as const)
        await expect(run(action, resumed.revision)).rejects.toMatchObject({
          status: 409,
        });
      expect(
        (await getCaseRefreshOperations()).refreshes[0]?.allowedActions,
      ).toEqual([]);
      expect(await db.query.caseRefreshes.findFirst()).toEqual(before);
    }
  });
});
