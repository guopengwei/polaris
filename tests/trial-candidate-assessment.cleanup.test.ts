import { randomUUID } from "node:crypto";
import {
  cleanupIncompleteTrialCriterionReviewBatches,
  cleanupOrphanTrialCandidateAssessmentPackages,
} from "@workers/cleanup/index";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  trialCandidateAssessmentCandidateIndex,
  trialCandidateAssessmentPackages,
  trialCandidateAssessments,
  trialCriterionReviewBatchPublications,
  trialCriterionReviewEvents,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

describe("Trial Candidate Assessment orphan cleanup", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  afterAll(() => context.dispose());

  it("removes only unpublished packages older than 24 hours", async () => {
    const patientId = randomUUID();
    const now = new Date("2026-08-22T12:00:00.000Z");
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Cleanup Patient",
      emailVerified: true,
      role: "patient",
      banned: false,
      createdAt: now,
      updatedAt: now,
    });

    async function seedPackage(
      id: string,
      createdAt: Date,
      published: boolean,
    ) {
      const packageKey = `trial-assessment-artifacts/${id}/package.json.gz`;
      const candidateKey = `trial-assessment-artifacts/${id}/candidate.json.gz`;
      await context.db.insert(trialCandidateAssessmentPackages).values({
        id,
        patientId,
        snapshotId: `snapshot:${id}`,
        contractVersion: "trial-candidate-assessment/2",
        lifecycle: "current",
        packageArtifactKey: packageKey,
        packageArtifactDigest: `sha256:${"a".repeat(64)}`,
        overviewJson: "{}",
        overviewDigest: `sha256:${"b".repeat(64)}`,
        expectedCandidateCount: 1,
        expectedDecisionCount: 0,
        candidateIndexDigest: `sha256:${"c".repeat(64)}`,
        decisionIndexDigest: `sha256:${"d".repeat(64)}`,
        createdAt,
      });
      await context.db.insert(trialCandidateAssessmentCandidateIndex).values({
        id: `${id}:candidate:000000`,
        packageId: id,
        patientId,
        candidateId: `candidate:${id}`,
        registryVersionId: `registry:${id}`,
        rank: 0,
        featured: true,
        reviewTier: "review-first",
        source: "ClinicalTrials.gov",
        freshness: "current",
        accountingState: "featured",
        lifecycle: "current",
        criterionStates: "[]",
        phases: "[]",
        countries: "[]",
        siteIds: "[]",
        minimumDistanceKm: null,
        interventionNames: "[]",
        modalities: "[]",
        mechanisms: "[]",
        recruitmentStatuses: "[]",
        preferenceFit: "unknown",
        artifactKey: candidateKey,
        artifactDigest: `sha256:${"e".repeat(64)}`,
      });
      await context.env.R2.put(packageKey, "package");
      await context.env.R2.put(candidateKey, "candidate");
      if (published) {
        await context.db.insert(trialCandidateAssessments).values({
          id,
          patientId,
          snapshotId: `snapshot:${id}`,
          contractVersion: "trial-candidate-assessment/2",
          lifecycle: "current",
          payload: "",
          payloadDigest: `sha256:${"a".repeat(64)}`,
          packageId: id,
          storageFormat: "r2-package-gzip/1",
          packageDigest: `sha256:${"a".repeat(64)}`,
          createdAt,
        });
      }
      return { packageKey, candidateKey };
    }

    const orphan = await seedPackage(
      "assessment-orphan-old",
      new Date("2026-08-20T00:00:00.000Z"),
      false,
    );
    const young = await seedPackage(
      "assessment-orphan-young",
      new Date("2026-08-22T00:00:00.000Z"),
      false,
    );
    const published = await seedPackage(
      "assessment-published-old",
      new Date("2026-08-20T00:00:00.000Z"),
      true,
    );

    await expect(
      cleanupOrphanTrialCandidateAssessmentPackages(
        context.db,
        context.env.R2,
        now,
      ),
    ).resolves.toEqual({ packagesDeleted: 1, objectsDeleted: 2 });

    await expect(context.env.R2.head(orphan.packageKey)).resolves.toBeNull();
    await expect(context.env.R2.head(orphan.candidateKey)).resolves.toBeNull();
    await expect(context.env.R2.head(young.packageKey)).resolves.toBeTruthy();
    await expect(
      context.env.R2.head(published.packageKey),
    ).resolves.toBeTruthy();
    expect(
      await context.db.query.trialCandidateAssessmentPackages.findMany(),
    ).toHaveLength(2);
  });

  it("removes only old criterion events without a publication marker", async () => {
    const patientId = randomUUID();
    const reviewerId = randomUUID();
    const assessmentId = randomUUID();
    const now = new Date("2026-08-23T12:00:00.000Z");
    await context.db.insert(user).values([
      {
        id: patientId,
        email: `${patientId}@example.com`,
        name: "Criterion Cleanup Patient",
        emailVerified: true,
        role: "patient",
        banned: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: reviewerId,
        email: `${reviewerId}@example.com`,
        name: "Criterion Cleanup Reviewer",
        emailVerified: true,
        role: "caregiver_oncologist",
        banned: false,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    await context.db.insert(trialCandidateAssessments).values({
      id: assessmentId,
      patientId,
      snapshotId: "cleanup-review-snapshot",
      contractVersion: "trial-candidate-assessment/4",
      lifecycle: "current",
      payload: "{}",
      payloadDigest: "test-only",
      createdAt: now,
    });
    const event = (id: string, batchId: string) => ({
      id,
      batchId,
      assessmentId,
      patientId,
      candidateId: "cleanup-candidate",
      criterionId: "cleanup-criterion",
      decision: "confirm" as const,
      originalState: "met" as const,
      reason: "cleanup test",
      registryDigest: `sha256:${"a".repeat(64)}`,
      patientManifestDigest: `sha256:${"b".repeat(64)}`,
      reviewerId,
      idempotencyKey: id,
      createdAt: new Date("2026-08-20T00:00:00.000Z"),
    });
    await context.db
      .insert(trialCriterionReviewEvents)
      .values([
        event("incomplete-review-event", "incomplete-review-batch"),
        event("published-review-event", "published-review-batch"),
      ]);
    await context.db.insert(trialCriterionReviewBatchPublications).values({
      id: "published-review-batch",
      assessmentId,
      patientId,
      candidateId: "cleanup-candidate",
      expectedEventCount: 1,
      eventDigest: `sha256:${"c".repeat(64)}`,
      publishedAt: new Date("2026-08-20T00:00:00.000Z"),
    });

    await expect(
      cleanupIncompleteTrialCriterionReviewBatches(context.db, now),
    ).resolves.toBe(1);
    expect(
      await context.db.query.trialCriterionReviewEvents.findMany(),
    ).toEqual([expect.objectContaining({ id: "published-review-event" })]);
  });
});
