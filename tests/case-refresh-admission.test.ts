import { claimAdmission } from "@workers/case-refresh/admission";
import type { Env } from "@workers/shared/bindings";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  analysisAdmissionReservations,
  caseRefreshes,
  caseRefreshItems,
  patientContextSnapshots,
  releaseSets,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

describe("Case Refresh admission", () => {
  const contextPromise = createTestContext({ seed: false });
  let context: Awaited<typeof contextPromise>;

  beforeAll(async () => {
    context = await contextPromise;
  });

  afterAll(() => context.dispose());

  it("enforces Worker capacity across release sets", async () => {
    const now = new Date("2026-09-05T04:00:00.000Z");
    await context.db.insert(user).values({
      id: "admission-patient",
      name: "Admission Fixture",
      email: "admission@example.com",
      emailVerified: true,
      role: "patient",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(releaseSets).values(
      ["old", "active"].map((suffix) => ({
        id: `release-admission-${suffix}`,
        gitSha: suffix,
        lockfileDigest: `sha256:${suffix}-lock`,
        migrationHighWaterMark: "0071",
        manifestDigest: `sha256:${suffix}-manifest`,
        status:
          suffix === "active" ? ("active" as const) : ("retired" as const),
        createdAt: now,
        updatedAt: now,
      })),
    );
    await context.db.insert(patientContextSnapshots).values({
      id: "snapshot-admission",
      patientId: "admission-patient",
      snapshotLevel: "patient",
      schemaVersion: 1,
      inputHash: "snapshot-admission-hash",
      documentCount: 0,
      summary: "fixture",
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    await context.db.insert(caseRefreshes).values(
      ["old", "active"].map((suffix) => ({
        id: `refresh-admission-${suffix}`,
        patientId: "admission-patient",
        trigger: "release_change" as const,
        actorKind: "system" as const,
        billingOwnerId: "admission-patient",
        snapshotId: "snapshot-admission",
        releaseSetId: `release-admission-${suffix}`,
        policyVersion: "policy-admission",
        idempotencyKey: `refresh-admission-${suffix}`,
        createdAt: now,
        updatedAt: now,
      })),
    );
    await context.db.insert(caseRefreshItems).values([
      {
        id: "item-admission-old",
        refreshId: "refresh-admission-old",
        sequence: 0,
        workType: "trial_candidate_assessment",
        admissionWeight: 10,
        status: "queued",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "item-admission-active",
        refreshId: "refresh-admission-active",
        sequence: 0,
        workType: "trial_candidate_assessment",
        admissionWeight: 5,
        status: "planned",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "item-admission-success",
        refreshId: "refresh-admission-active",
        sequence: 1,
        workType: "guideline_recommendation",
        admissionWeight: 1,
        status: "planned",
        createdAt: now,
        updatedAt: now,
      },
    ]);
    await context.db.insert(analysisAdmissionReservations).values({
      id: "reservation-admission-old",
      refreshItemId: "item-admission-old",
      releaseSetId: "release-admission-old",
      worker: "trial-matcher",
      weight: 10,
      state: "active",
      leaseToken: "lease-admission-old",
      leaseExpiresAt: new Date(now.getTime() + 10 * 60_000),
      createdAt: now,
      updatedAt: now,
    });
    const env = context.env as Env & {
      CASE_REFRESH_CAPACITY_TRIAL_MATCHER: string;
    };
    env.CASE_REFRESH_CAPACITY_TRIAL_MATCHER = "10";

    await expect(
      claimAdmission({
        env,
        db: context.db,
        refreshItemId: "item-admission-active",
        releaseSetId: "release-admission-active",
        worker: "trial-matcher",
        weight: 5,
        now,
      }),
    ).resolves.toBe(false);
    await expect(
      claimAdmission({
        env,
        db: context.db,
        refreshItemId: "item-admission-success",
        releaseSetId: "release-admission-active",
        worker: "guideline",
        weight: 1,
        now,
      }),
    ).resolves.toBe(true);
    await expect(
      context.db.query.analysisAdmissionReservations.findFirst({
        where: (reservation, { eq }) =>
          eq(reservation.refreshItemId, "item-admission-success"),
      }),
    ).resolves.toMatchObject({
      releaseSetId: "release-admission-active",
      worker: "guideline",
      weight: 1,
    });
  });
});
