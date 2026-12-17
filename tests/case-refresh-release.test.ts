import { processCaseRefreshMessage } from "@workers/case-refresh/orchestrator";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import {
  getActiveReleaseSet,
  REQUIRED_RELEASE_WORKERS,
} from "~/lib/case-refresh/release";
import {
  caseRefreshes,
  patientAnalysisState,
  releaseActivations,
  releaseContracts,
  releaseGraphAttestations,
  releaseSetEvents,
  releaseSetMembers,
  releaseSets,
} from "~/lib/database/schema";
import { getCaseRefreshOperations } from "~/lib/services/case-refresh-operations.server";
import { activateReleaseSet } from "~/lib/services/case-refresh-release.server";
import { isCaseRefreshCutoverActive } from "~/lib/services/case-refresh-run-all-compat.server";
import { createTestContext } from "./utils/test-env";

describe("Case Refresh release activation", () => {
  const contextPromise = createTestContext();
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };
  let context: Awaited<typeof contextPromise>;

  beforeAll(async () => {
    context = await contextPromise;
    runtime.__CLOUDFLARE_ENV__ = context.env;
    const now = new Date("2026-09-04T10:00:00.000Z");
    await context.db.insert(releaseSets).values([
      {
        id: "release-old",
        gitSha: "old",
        lockfileDigest: "sha256:old-lock",
        migrationHighWaterMark: "0062",
        manifestDigest: "sha256:old-manifest",
        manifestSignature: "hmac-sha256:old-signed",
        runtimeMode: "legacy",
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "release-prepared",
        gitSha: "a".repeat(40),
        lockfileDigest: "sha256:new-lock",
        migrationHighWaterMark: "0069",
        manifestDigest: "sha256:new-manifest",
        manifestSignature: "hmac-sha256:signed",
        status: "prepared",
        preparedAt: now,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    await context.db.insert(releaseSetMembers).values(
      ["release-old", "release-prepared"].flatMap((releaseSetId) =>
        REQUIRED_RELEASE_WORKERS.map((workerName) => ({
          id: `${releaseSetId}:${workerName}`,
          releaseSetId,
          workerName,
          workerVersionId: `version:${workerName}`,
          wranglerConfigDigest: `sha256:${workerName}`,
          status: "verified" as const,
          verifiedAt: now,
          createdAt: now,
          updatedAt: now,
        })),
      ),
    );
    for (const family of [
      "guideline_recommendation",
      "guideline_analysis",
      "second_opinion",
      "trial_candidate_assessment",
      "molecular_tumor_board",
    ] as const) {
      await context.db.insert(releaseContracts).values({
        id: `prepared:${family}`,
        releaseSetId: "release-prepared",
        reportFamily: family,
        model: "gemini-4-hydrogen",
        promptVersion: 1,
        schemaVersion: 1,
        policyVersion: "policy-1",
        requiresPdf: family !== "guideline_recommendation",
        createdAt: now,
      });
    }
  });

  afterAll(() => {
    vi.unstubAllEnvs();
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("switches the canonical pointer once and rejects stale activation", async () => {
    runtime.__CLOUDFLARE_ENV__ = { ...context.env, ENVIRONMENT: "staging" };
    vi.stubEnv("POLARIS_BUILD_SHA", "b".repeat(40));
    await expect(
      activateReleaseSet({
        actorId: "admin_user_default",
        releaseSetId: "release-prepared",
        expectedActiveReleaseSetId: null,
        expectedRevision: 0,
        reason: "different browser-qualified revision",
      }),
    ).rejects.toMatchObject({ status: 409 });
    expect(await context.db.select().from(releaseSetEvents)).toHaveLength(0);
    vi.stubEnv("POLARIS_BUILD_SHA", "a".repeat(40));
    await expect(
      activateReleaseSet({
        actorId: "admin_user_default",
        releaseSetId: "release-prepared",
        expectedActiveReleaseSetId: null,
        expectedRevision: 0,
        reason: "same commit without qualified graph",
      }),
    ).rejects.toMatchObject({ status: 409 });
    expect(await context.db.select().from(releaseSetEvents)).toHaveLength(0);
    await context.db.insert(releaseGraphAttestations).values({
      id: "global",
      generation: "00000000-0000-4000-8000-000000000001",
      deploying: false,
      graphDigest: `sha256:${"a".repeat(64)}`,
      releaseSetId: "release-prepared",
      manifestDigest: "sha256:new-manifest",
      verifiedAt: new Date(),
    });
    const receipt = await activateReleaseSet({
      actorId: "admin_user_default",
      releaseSetId: "release-prepared",
      expectedActiveReleaseSetId: null,
      expectedRevision: 0,
      reason: "qualified staging release",
    });
    expect(receipt).toMatchObject({
      releaseSetId: "release-prepared",
      previousReleaseSetId: "release-old",
      revision: 1,
    });
    expect(
      await context.db.query.releaseActivations.findFirst({
        where: eq(releaseActivations.id, "global"),
      }),
    ).toMatchObject({
      activeReleaseSetId: "release-prepared",
      previousReleaseSetId: "release-old",
      revision: 1,
    });
    expect(await context.db.select().from(releaseSetEvents)).toHaveLength(1);
    expect(await isCaseRefreshCutoverActive()).toBe(true);
    expect(await getActiveReleaseSet(context.db)).toMatchObject({
      release: { id: "release-prepared" },
    });
    await expect(
      activateReleaseSet({
        actorId: "admin_user_default",
        releaseSetId: "release-prepared",
        expectedActiveReleaseSetId: null,
        expectedRevision: 0,
        reason: "stale duplicate",
      }),
    ).rejects.toMatchObject({ status: 409 });

    await context.db.insert(patientAnalysisState).values({
      id: "state-before-release-rollback",
      patientId: "admin_user_default",
      reportFamily: "guideline_recommendation",
      currentness: "current",
      artifactId: "artifact-before-release-rollback",
      releaseSetId: "release-prepared",
      updatedAt: new Date("2026-09-04T10:05:00.000Z"),
    });

    const rollback = await activateReleaseSet({
      actorId: "admin_user_default",
      releaseSetId: "release-old",
      expectedActiveReleaseSetId: "release-prepared",
      expectedRevision: 1,
      reason: "staging rollback rehearsal",
    });
    expect(rollback).toMatchObject({
      releaseSetId: "release-old",
      previousReleaseSetId: "release-prepared",
      revision: 2,
    });
    expect(await isCaseRefreshCutoverActive()).toBe(false);
    expect(await getActiveReleaseSet(context.db)).toBeNull();
    expect(await context.db.select().from(releaseSetEvents)).toHaveLength(2);
    await expect(
      context.db.query.patientAnalysisState.findFirst({
        where: eq(patientAnalysisState.id, "state-before-release-rollback"),
      }),
    ).resolves.toMatchObject({
      currentness: "stale",
      reasonCode: "release_contract_changed",
      refreshId: null,
      refreshItemId: null,
    });

    const refreshCount = (await context.db.select().from(caseRefreshes)).length;
    await processCaseRefreshMessage(context.env, {
      version: 1,
      type: "snapshot_changed",
      eventId: "post-rollback-snapshot-event",
      patientId: "post-rollback-patient",
      previousSnapshotId: null,
      currentSnapshotId: "post-rollback-snapshot",
      changedInsightIds: [],
      occurredAt: Date.now(),
    });
    expect(await context.db.select().from(caseRefreshes)).toHaveLength(
      refreshCount,
    );
  });

  it("keeps active and rollback releases visible beyond the recent limit", async () => {
    const createdAt = new Date("2026-09-04T11:00:00.000Z");
    await context.db.insert(releaseSets).values(
      Array.from({ length: 11 }, (_, index) => ({
        id: `release-newer-${index}`,
        gitSha: `newer-${index}`,
        lockfileDigest: `sha256:newer-lock-${index}`,
        migrationHighWaterMark: "0070",
        manifestDigest: `sha256:newer-manifest-${index}`,
        manifestSignature: `hmac-sha256:newer-signed-${index}`,
        status: "prepared" as const,
        createdAt: new Date(createdAt.getTime() + index * 1_000),
        updatedAt: new Date(createdAt.getTime() + index * 1_000),
      })),
    );

    const operations = await getCaseRefreshOperations();
    expect(operations.releases.map(({ id }) => id)).toEqual(
      expect.arrayContaining(["release-old", "release-prepared"]),
    );
  });
});
