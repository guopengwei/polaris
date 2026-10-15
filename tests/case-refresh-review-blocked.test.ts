import { admitReadyCaseRefreshItems } from "@workers/case-refresh/orchestrator";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import {
  caseRefreshes,
  caseRefreshItems,
  patientContextSnapshots,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

it("shows review instead of processing when every remaining analysis is review-blocked", async () => {
  const context = await createTestContext({ seed: false });
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };
  runtime.__CLOUDFLARE_ENV__ = context.env;
  const now = new Date("2026-10-08T14:00:00Z");
  try {
    await context.db.insert(user).values({
      id: "debug-patient",
      name: "Fixture",
      email: "debug@example.invalid",
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(releaseSets).values({
      id: "debug-release",
      gitSha: "fixture",
      lockfileDigest: "fixture",
      migrationHighWaterMark: "0071",
      manifestDigest: "fixture",
      status: "prepared",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientContextSnapshots).values({
      id: "debug-snapshot",
      patientId: "debug-patient",
      snapshotLevel: "patient",
      schemaVersion: 1,
      inputHash: "fixture",
      documentCount: 0,
      summary: "fixture",
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    await context.db.insert(caseRefreshes).values({
      initializedRevision: 1,
      id: "debug-refresh",
      patientId: "debug-patient",
      trigger: "user_request",
      actorKind: "user",
      actorId: "debug-patient",
      billingOwnerId: "debug-patient",
      snapshotId: "debug-snapshot",
      releaseSetId: "debug-release",
      policyVersion: "fixture",
      status: "queued",
      idempotencyKey: "debug-refresh",
      createdAt: now,
      updatedAt: now,
    });
    for (const [sequence, workType, status] of [
      [0, "guideline_recommendation", "review_required"],
      [1, "guideline_analysis", "blocked"],
      [2, "trial_candidate_assessment", "failed"],
    ] as const) {
      await context.db.insert(caseRefreshItems).values({
        id: `debug-item-${sequence}`,
        refreshId: "debug-refresh",
        sequence,
        workType,
        status,
        admissionWeight: 1,
        createdAt: now,
        updatedAt: now,
      });
    }
    expect(
      await admitReadyCaseRefreshItems(context.env, "debug-refresh"),
    ).toEqual({ admitted: 0, capacityBlocked: 0, terminal: 0 });
    const parent = await context.db.query.caseRefreshes.findFirst({
      where: eq(caseRefreshes.id, "debug-refresh"),
    });
    expect(parent?.status).toBe("waiting_for_review");
  } finally {
    delete runtime.__CLOUDFLARE_ENV__;
    context.dispose();
  }
});
