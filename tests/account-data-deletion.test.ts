import { randomUUID } from "node:crypto";
import { reconcileOriginalUploadOwner } from "@workers/shared/upload-intents";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  artifactDeletionItems,
  artifactDeletionJobs,
  documents,
  documentUploadAttempts,
  reportPdfDerivatives,
  trialCandidateAssessmentCandidateIndex,
  trialCandidateAssessmentPackages,
  user,
} from "~/lib/database/schema";
import { buildPdfPresentationKey } from "~/lib/report-pdf/presentation";
import { deleteAccountR2Artifacts } from "~/lib/services/account-data-deletion.server";
import { processArtifactDeletionJob } from "~/lib/services/artifact-deletion.server";
import {
  confirmPdfDerivative,
  registerPdfDerivative,
} from "~/lib/services/report-pdf-ownership.server";
import { createTestContext } from "./utils/test-env";

describe("account R2 artifact deletion", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeEach(async () => {
    context = await createTestContext();
  });

  afterEach(() => context.dispose());

  it("keeps an independent writer drain and verifies the complete original-upload prefix even after lost acknowledgement", async () => {
    const now = new Date();
    const patientId = "gone-a";
    const jobId = `account:${patientId}`;
    const later = new Date(now.getTime() + 3700000);
    const key = `documents/${patientId}/legacy-name.pdf`;
    const other = "documents/gone-ab/other";
    const {
      db,
      env: { R2: r2, DB },
    } = context;
    await db.insert(user).values({
      id: patientId,
      name: "Owner",
      email: "owner@example.test",
      role: "patient",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
    await db.insert(documentUploadAttempts).values({
      id: "upload",
      patientId,
      idempotencyKey: "intent",
      storageKey: key,
      status: "initializing",
      createdAt: now,
      updatedAt: now,
    });
    await db.delete(user).where(eq(user.id, patientId));
    expect(await db.select().from(documentUploadAttempts)).toHaveLength(0);
    expect(await processArtifactDeletionJob({ db, r2, jobId, now })).toBe(
      "skipped",
    );
    await r2.put(key, "late");
    await r2.put(`${key}.unlisted`, "lost ack");
    await r2.put(other, "other");
    expect(
      await processArtifactDeletionJob({ db, r2, jobId, now: later }),
    ).toBe("completed");
    expect(
      (await r2.list({ prefix: `documents/${patientId}/` })).objects,
    ).toHaveLength(0);
    expect(await r2.head(other)).not.toBeNull();
    const receipts = await db.select().from(artifactDeletionItems);
    expect(receipts).toHaveLength(2);
    expect(JSON.stringify(receipts)).not.toContain("legacy-name");
    await r2.put(key, "delayed");
    await expect(reconcileOriginalUploadOwner(DB, patientId)).rejects.toThrow(
      "upload_owner_erased",
    );
    expect(
      await processArtifactDeletionJob({ db, r2, jobId, now: later }),
    ).toBe("completed");
    expect(await r2.head(key)).toBeNull();
  });
  it("retains a pending manifest through late PDF uploads and sweeps all prior versions only for the erased account", async () => {
    const patientId = "owner-a";
    const now = new Date();
    const later = new Date(now.getTime() + 60 * 60_000);
    for (const id of [patientId, "owner-ab"])
      await context.db.insert(user).values({
        id,
        name: id,
        email: `${id}@example.test`,
        role: "patient",
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      });
    const source = {
      patientId,
      reportId: "report-a",
      reportType: "guideline" as const,
    };
    const key = buildPdfPresentationKey(source);
    const otherKey = buildPdfPresentationKey({
      ...source,
      patientId: "owner-ab",
    });
    const history = Array.from(
      { length: 55 },
      (_, i) => `reports/${patientId}/guideline/old-${i}/presentation-v1.pdf`,
    );
    const jobId = `account:${patientId}`;
    const sweep = { db: context.db, r2: context.env.R2, jobId };
    await context.env.R2.put(otherKey, "other");
    for (const version of history) await context.env.R2.put(version, "prior");
    await registerPdfDerivative(context.db, source, true);
    await registerPdfDerivative(context.db, source, false);
    await context.db.delete(user).where(eq(user.id, patientId));
    expect(await context.db.select().from(reportPdfDerivatives)).toHaveLength(
      0,
    );
    expect(await processArtifactDeletionJob({ ...sweep, now })).toBe("skipped");
    expect(
      await context.db.query.artifactDeletionItems.findFirst({
        where: eq(artifactDeletionItems.jobId, jobId),
      }),
    ).toMatchObject({ artifactKey: key, status: "pending" });
    await expect(
      registerPdfDerivative(context.db, source, true),
    ).rejects.toThrow();
    await context.env.R2.put(key, "already in flight");
    await expect(confirmPdfDerivative(context.db, source)).rejects.toThrow(
      "report-pdf-owner-gone",
    );
    expect(await processArtifactDeletionJob({ ...sweep, now: later })).toBe(
      "pending",
    );
    expect(await processArtifactDeletionJob({ ...sweep, now: later })).toBe(
      "completed",
    );
    expect(
      (await context.env.R2.list({ prefix: `reports/${patientId}/` })).objects,
    ).toHaveLength(0);
    expect(await context.env.R2.head(otherKey)).not.toBeNull();
    await context.env.R2.put(key, "late acknowledgement");
    await expect(confirmPdfDerivative(context.db, source)).rejects.toThrow();
    expect(await processArtifactDeletionJob({ ...sweep, now: later })).toBe(
      "completed",
    );
    expect(await context.env.R2.head(key)).toBeNull();
    expect(await context.env.R2.head(otherKey)).not.toBeNull();
  });
  it("reopens an active report sweep when a late acknowledgement lands after prefix verification", async () => {
    const patientId = "late-report-owner";
    const jobId = `account:${patientId}`;
    const now = new Date();
    const later = new Date(now.getTime() + 60 * 60_000);
    const {
      db,
      env: { R2: r2 },
    } = context;
    await db.insert(user).values({
      id: patientId,
      name: "Synthetic Patient",
      email: "late-owner@example.test",
      role: "patient",
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
    const source = {
      patientId,
      reportId: "late-report",
      reportType: "guideline" as const,
    };
    const key = buildPdfPresentationKey(source);
    await registerPdfDerivative(db, source, true);
    await db.delete(user).where(eq(user.id, patientId));
    const read = r2.list.bind(r2);
    let delayed = false;
    const intercepted = vi
      .spyOn(r2, "list")
      .mockImplementation(async (options) => {
        const page = await read(options);
        if (
          !delayed &&
          options?.prefix === `reports/${patientId}/` &&
          options?.limit === 1
        ) {
          delayed = true;
          await r2.put(key, "synthetic delayed write");
          await expect(confirmPdfDerivative(db, source)).rejects.toThrow(
            "report-pdf-owner-gone",
          );
        }
        return page;
      });
    expect(
      await processArtifactDeletionJob({ db, r2, jobId, now: later }),
    ).toBe("pending");
    expect(delayed).toBe(true);
    expect(
      await db.query.artifactDeletionJobs.findFirst({
        where: eq(artifactDeletionJobs.id, jobId),
      }),
    ).toMatchObject({ status: "pending", completedAt: null });
    intercepted.mockRestore();
    expect(
      await processArtifactDeletionJob({ db, r2, jobId, now: later }),
    ).toBe("completed");
    expect(await r2.head(key)).toBeNull();
  });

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
