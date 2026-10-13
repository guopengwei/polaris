import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  documents,
  trialCandidateAssessmentCandidateIndex,
  trialCandidateAssessmentPackages,
  user,
} from "~/lib/database/schema";
import { deleteAccountR2Artifacts } from "~/lib/services/account-data-deletion.server";
import { createTestContext } from "./utils/test-env";

describe("account R2 artifact deletion", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeEach(async () => {
    context = await createTestContext();
  });

  afterEach(() => context.dispose());

  it("durably inventories managed avatar and medical binaries with DB deletion", async () => {
    const patientId = randomUUID();
    const documentId = randomUUID();
    const avatarKey = `user-avatar/${patientId}.png`;
    const documentKey = `patients/${patientId}/documents/${documentId}.pdf`;
    const assessmentPackageKey =
      "trial-assessment-artifacts/opaque/package/digest.json.gz";
    const assessmentCandidateKey =
      "trial-assessment-artifacts/opaque/candidate/digest.json.gz";
    const now = new Date();

    await context.db.insert(user).values({
      id: patientId,
      name: "Deletion Patient",
      email: `${patientId}@example.com`,
      emailVerified: true,
      image: `${avatarKey}?v=1`,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      title: "Report",
      documentType: "pathology",
      sourceType: "upload",
      storageKey: documentKey,
      checksum: "checksum",
      contentType: "application/pdf",
      sizeBytes: 10,
      language: "en",
      status: "ready",
      priority: "standard",
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      archivedAt: null,
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(trialCandidateAssessmentPackages).values({
      id: "assessment-deletion",
      patientId,
      snapshotId: "snapshot-deletion",
      contractVersion: "trial-candidate-assessment/2",
      lifecycle: "current",
      packageArtifactKey: assessmentPackageKey,
      packageArtifactDigest: `sha256:${"a".repeat(64)}`,
      overviewJson: "{}",
      overviewDigest: `sha256:${"b".repeat(64)}`,
      expectedCandidateCount: 1,
      expectedDecisionCount: 0,
      candidateIndexDigest: `sha256:${"c".repeat(64)}`,
      decisionIndexDigest: `sha256:${"d".repeat(64)}`,
      createdAt: now,
    });
    await context.db.insert(trialCandidateAssessmentCandidateIndex).values({
      id: "assessment-deletion:candidate:000000",
      packageId: "assessment-deletion",
      patientId,
      candidateId: "candidate-deletion",
      registryVersionId: "registry-deletion",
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
      artifactKey: assessmentCandidateKey,
      artifactDigest: `sha256:${"e".repeat(64)}`,
    });
    await context.env.R2.put(avatarKey, "avatar");
    await context.env.R2.put(documentKey, "medical document");
    await context.env.R2.put(assessmentPackageKey, "assessment package");
    await context.env.R2.put(assessmentCandidateKey, "candidate view");

    await context.db.delete(user).where(eq(user.id, patientId));
    await expect(
      deleteAccountR2Artifacts({
        accountId: patientId,
        env: context.env,
        database: context.db,
      }),
    ).resolves.toEqual({ deletedObjectCount: 4 });

    await expect(context.env.R2.head(avatarKey)).resolves.toBeNull();
    await expect(context.env.R2.head(documentKey)).resolves.toBeNull();
    await expect(context.env.R2.head(assessmentPackageKey)).resolves.toBeNull();
    await expect(
      context.env.R2.head(assessmentCandidateKey),
    ).resolves.toBeNull();
    expect(
      await context.db.query.user.findFirst({
        where: (fields, { eq }) => eq(fields.id, patientId),
      }),
    ).toBeUndefined();
  });
});
