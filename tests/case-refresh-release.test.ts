import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { REQUIRED_RELEASE_WORKERS } from "~/lib/case-refresh/release";
import {
  releaseActivations,
  releaseContracts,
  releaseSetEvents,
  releaseSetMembers,
  releaseSets,
} from "~/lib/database/schema";
import { activateReleaseSet } from "~/lib/services/case-refresh-release.server";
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
        status: "active",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "release-prepared",
        gitSha: "new",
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
      REQUIRED_RELEASE_WORKERS.map((workerName) => ({
        id: `member:${workerName}`,
        releaseSetId: "release-prepared",
        workerName,
        workerVersionId: `version:${workerName}`,
        wranglerConfigDigest: `sha256:${workerName}`,
        status: "verified" as const,
        verifiedAt: now,
        createdAt: now,
        updatedAt: now,
      })),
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
        model: "gemini-3.8-flash",
        promptVersion: 1,
        schemaVersion: 1,
        policyVersion: "policy-1",
        requiresPdf: family !== "guideline_recommendation",
        createdAt: now,
      });
    }
  });

  afterAll(() => {
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("switches the canonical pointer once and rejects stale activation", async () => {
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
    await expect(
      activateReleaseSet({
        actorId: "admin_user_default",
        releaseSetId: "release-prepared",
        expectedActiveReleaseSetId: null,
        expectedRevision: 0,
        reason: "stale duplicate",
      }),
    ).rejects.toMatchObject({ status: 409 });
  });
});
