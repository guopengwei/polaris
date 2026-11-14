import type { Env } from "@workers/shared/bindings";
import { CASE_REFRESH_WORK_TYPES } from "~/lib/case-refresh/types";
import {
  caseRefreshDependencies,
  caseRefreshes,
  caseRefreshItems,
  clinicalReviewTasks,
  patientContextSnapshots,
  releaseActivations,
  releaseContracts,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./test-env";
export async function fixture() {
  const context = await createTestContext({ seed: false });
  (
    globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
  ).__CLOUDFLARE_ENV__ = context.env;
  const now = new Date();
  await context.db.insert(user).values({
    id: "patient-fixture",
    name: "Fixture",
    email: "patient@example.invalid",
    role: "patient",
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(releaseSets).values({
    id: "release",
    gitSha: "test",
    lockfileDigest: "test",
    migrationHighWaterMark: "0073",
    manifestDigest: "test",
    status: "active",
    activatedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(releaseActivations).values({
    id: "active",
    activatedBy: "patient-fixture",
    activatedAt: now,
    activeReleaseSetId: "release",
    revision: 1,
    updatedAt: now,
  });
  for (const family of CASE_REFRESH_WORK_TYPES)
    await context.db.insert(releaseContracts).values({
      id: `contract:${family}`,
      releaseSetId: "release",
      reportFamily: family,
      model: "gemini-4-hydrogen",
      promptVersion: 1,
      schemaVersion: 1,
      policyVersion: "test",
      requiresPdf: family !== "guideline_recommendation",
      createdAt: now,
    });
  await context.db.insert(patientContextSnapshots).values({
    id: "snapshot",
    patientId: "patient-fixture",
    snapshotLevel: "patient-fixture",
    schemaVersion: 3,
    inputHash: "initial",
    summary: "fixture",
    documentCount: 0,
    generatedAt: now,
    createdAt: now,
    lastAccessedAt: now,
  });
  await context.db.insert(caseRefreshes).values({
    id: "refresh",
    patientId: "patient-fixture",
    actorKind: "user",
    actorId: "patient-fixture",
    billingOwnerId: "patient-fixture",
    trigger: "user_request",
    idempotencyKey: "initial",
    snapshotId: "snapshot",
    releaseSetId: "release",
    policyVersion: "test",
    status: "waiting_for_review",
    createdAt: now,
    updatedAt: now,
  });
  for (const [sequence, workType] of CASE_REFRESH_WORK_TYPES.entries())
    await context.db.insert(caseRefreshItems).values({
      id: `item:${workType}`,
      refreshId: "refresh",
      sequence,
      workType,
      status:
        sequence === 0
          ? "review_required"
          : sequence < 3
            ? "blocked"
            : "failed",
      admissionWeight: 1,
      createdAt: now,
      updatedAt: now,
    });
  for (const [itemId, prerequisiteItemId] of [
    ["item:guideline_analysis", "item:guideline_recommendation"],
    ["item:second_opinion", "item:guideline_analysis"],
  ] as const)
    await context.db.insert(caseRefreshDependencies).values({
      id: crypto.randomUUID(),
      refreshId: "refresh",
      itemId,
      prerequisiteItemId,
      createdAt: now,
    });
  await context.db.insert(clinicalReviewTasks).values({
    id: "condition-review",
    patientId: "patient-fixture",
    refreshId: "refresh",
    refreshItemId: "item:guideline_recommendation",
    kind: "missing_condition_evidence",
    inputFingerprint: "snapshot:condition",
    policyVersion: "test",
    createdAt: now,
    updatedAt: now,
  });
  return context;
}
export function dispose(context: Awaited<ReturnType<typeof fixture>>) {
  delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
    .__CLOUDFLARE_ENV__;
  context.dispose();
}
