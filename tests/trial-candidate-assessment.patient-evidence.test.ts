import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  biomarkerResults,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientContextSnapshots,
  patientEvidenceReviewEvents,
  patientProfiles,
  trialCandidateAssessments,
  user,
} from "~/lib/database/schema";
import { serializePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import { constructPatientEvidenceManifest } from "~/lib/trial-candidate-assessment";
import { createTestContext } from "./utils/test-env";

describe("patient-evidence-manifest/2", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let patientId: string;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  beforeEach(async () => {
    await context.db.delete(patientEvidenceReviewEvents).run();
    await context.db.delete(trialCandidateAssessments).run();
    await context.db.delete(biomarkerResults).run();
    await context.db.delete(patientContextSnapshots).run();
    await context.db.delete(patientProfiles).run();
    await context.db.delete(user).run();
    patientId = randomUUID();
    const now = new Date("2026-08-22T00:00:00.000Z");
    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Evidence Patient",
      emailVerified: true,
      role: "patient",
      banned: false,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Cholangiocarcinoma",
      diagnosisStage: "Stage IV",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientContextSnapshots).values({
      id: "snapshot-evidence-v3",
      patientId,
      snapshotLevel: "full",
      inputHash: `sha256:${"a".repeat(64)}`,
      documentCount: 0,
      summary: "A free-text summary that must not enter governed evidence.",
      metadata: serializePatientSnapshotMetadata({
        condition: {
          label: "Cholangiocarcinoma",
          source: "profile",
          selectionRule: "explicit_profile",
        },
      }),
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
    await context.db.insert(biomarkerResults).values([
      {
        id: "fgfr-old",
        patientId,
        biomarker: "FGFR2",
        resultType: "qualitative",
        stringValue: "fusion detected",
        unit: "",
        observedAt: "2025-01-01",
        category: "cancer_biomarker",
        relevanceReasons: "[]",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "fgfr-new",
        patientId,
        biomarker: "FGFR2",
        resultType: "qualitative",
        stringValue: "not detected",
        unit: "",
        observedAt: "2026-08-01",
        category: "cancer_biomarker",
        relevanceReasons: "[]",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: "hemoglobin",
        patientId,
        biomarker: "Hemoglobin",
        resultType: "numeric",
        value: 10,
        unit: "g/dL",
        observedAt: "2026-08-01",
        category: "blood_counts",
        relevanceReasons: "[]",
        createdAt: now,
        updatedAt: now,
      },
    ]);
  });

  afterAll(() => context.dispose());

  async function contextSnapshot() {
    const snapshot = await context.db.query.patientContextSnapshots.findFirst();
    if (!snapshot) throw new Error("missing-test-snapshot");
    return snapshot;
  }

  it("constructs a frozen complete governed manifest without promoting extracted facts", async () => {
    const manifest = await constructPatientEvidenceManifest({
      db: context.db,
      contextSnapshot: await contextSnapshot(),
    });

    expect(Object.isFrozen(manifest.snapshot)).toBe(true);
    expect(Object.isFrozen(manifest.snapshot.evidence)).toBe(true);
    expect(manifest.snapshot.metadata).toMatchObject({
      schemaVersion: 3,
      manifestPolicyVersion: "patient-evidence-manifest/2",
    });
    expect(
      manifest.snapshot.evidence.every(
        (fact) => fact.verification === "unverified",
      ),
    ).toBe(true);
    expect(manifest.snapshot.evidence.map((fact) => fact.value)).not.toContain(
      "A free-text summary that must not enter governed evidence.",
    );
    expect(
      manifest.snapshot.evidence.find(
        (fact) => fact.id === "selected-disease:snapshot-evidence-v3",
      ),
    ).toMatchObject({
      verification: "unverified",
      evidenceAuthority: "resolved-primary-disease",
    });
    expect(
      manifest.snapshot.evidence.find(
        (fact) => fact.id === "biomarker-fact:fgfr-old",
      ),
    ).toMatchObject({
      contradiction: "superseded",
      permittedUse: "display-only",
      evidenceAuthority: "resolved-molecular-finding",
    });
    expect(
      manifest.snapshot.evidence.find(
        (fact) => fact.id === "biomarker-fact:fgfr-new",
      ),
    ).toMatchObject({
      contradiction: "none",
      permittedUse: "trial-screening",
      evidenceAuthority: "resolved-molecular-finding",
    });
    expect(JSON.stringify(manifest.snapshot)).not.toContain("Hemoglobin");
    await expect(manifest.assertSourcesUnchanged()).resolves.toBeUndefined();
  });

  it("rechecks archived sources, superseded extractions and deliberately retained labs", async () => {
    const now = new Date();
    const documentId = "evidence-document";
    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      storageKey: documentId,
      checksum: documentId,
      contentType: "text/plain",
      sizeBytes: 20,
      status: "ready",
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    const job = {
      documentId,
      patientId,
      jobType: "analysis",
      queuedAt: now,
      updatedAt: now,
    };
    await context.db
      .insert(documentProcessingJobs)
      .values({ id: "old-evidence-job", ...job });
    await context.db
      .update(biomarkerResults)
      .set({ documentId, sourceJobId: "old-evidence-job" })
      .where(eq(biomarkerResults.id, "fgfr-new"));
    const manifest = () =>
      contextSnapshot().then((contextSnapshot) =>
        constructPatientEvidenceManifest({ db: context.db, contextSnapshot }),
      );
    const hasFinding = async () =>
      (await manifest()).snapshot.evidence.some(
        (fact) => fact.id === "biomarker-fact:fgfr-new",
      );
    const current = await manifest();
    expect(await hasFinding()).toBe(true);
    await context.db
      .insert(documentProcessingJobs)
      .values({ id: "new-evidence-job", ...job });
    await expect(current.assertSourcesUnchanged()).rejects.toThrow();
    expect(await hasFinding()).toBe(false);
    await context.db.insert(documentInsights).values({
      jobId: "new-evidence-job",
      documentId,
      patientId,
      insightMetadata: JSON.stringify({
        retainedLabSourceJobIds: ["old-evidence-job"],
      }),
      createdAt: now,
      updatedAt: now,
    });
    expect(await hasFinding()).toBe(true);
    await context.db
      .update(documents)
      .set({ status: "archived" })
      .where(eq(documents.id, documentId));
    expect(await hasFinding()).toBe(false);
    expect(
      (await manifest()).snapshot.evidence.some(
        (fact) => fact.id === "biomarker-fact:fgfr-old",
      ),
    ).toBe(true);
  });

  it("permits governed diagnoses for eligibility drafting without admitting free-text summaries", async () => {
    const manifest = await constructPatientEvidenceManifest({
      db: context.db,
      contextSnapshot: await contextSnapshot(),
      policyVersion: "patient-evidence-manifest/3",
    });

    expect(manifest.snapshot.metadata).toMatchObject({
      schemaVersion: 4,
      manifestPolicyVersion: "patient-evidence-manifest/3",
    });
    expect(
      manifest.snapshot.evidence.find(
        (fact) =>
          fact.kind === "diagnosis" && fact.value === "Cholangiocarcinoma",
      )?.permittedUse,
    ).toBe("eligibility-drafting");
    expect(JSON.stringify(manifest.snapshot)).not.toContain(
      "A free-text summary that must not enter governed evidence.",
    );
  });

  it("applies reviews only on reassessment while the source digest matches and fails closed on drift", async () => {
    const first = await constructPatientEvidenceManifest({
      db: context.db,
      contextSnapshot: await contextSnapshot(),
    });
    const disease = first.snapshot.evidence.find(
      (fact) => fact.id === "selected-disease:snapshot-evidence-v3",
    );
    if (!disease?.sourceId || !disease.sourceDigest) {
      throw new Error("missing-governed-source");
    }
    await context.db.insert(trialCandidateAssessments).values({
      id: "assessment-review-source",
      patientId,
      snapshotId: first.snapshot.id,
      contractVersion: "trial-candidate-assessment/3",
      lifecycle: "current",
      payload: "{}",
      payloadDigest: `sha256:${"b".repeat(64)}`,
      createdAt: new Date("2026-08-22T00:00:00.000Z"),
    });
    await context.db.insert(patientEvidenceReviewEvents).values({
      id: "review-verify-disease",
      patientId,
      assessmentId: "assessment-review-source",
      evidenceId: disease.id,
      sourceId: disease.sourceId,
      sourceDigest: disease.sourceDigest,
      decision: "verify",
      reason: "Confirmed against the oncology record.",
      idempotencyKey: "verify-disease-once",
      reviewedBy: "oncologist-1",
      createdAt: new Date("2026-08-22T01:00:00.000Z"),
    });

    expect(disease.verification).toBe("unverified");
    const reassessment = await constructPatientEvidenceManifest({
      db: context.db,
      contextSnapshot: await contextSnapshot(),
    });
    expect(
      reassessment.snapshot.evidence.find((fact) => fact.id === disease.id),
    ).toMatchObject({
      verification: "verified",
      evidenceAuthority: "clinician-verified",
      review: { decision: "verify" },
    });

    await context.db
      .update(patientProfiles)
      .set({ diagnosisStage: "Stage IVA", updatedAt: new Date() })
      .where(eq(patientProfiles.patientId, patientId));
    await expect(first.assertSourcesUnchanged()).rejects.toThrow(
      "patient-evidence-source-drift",
    );
    const afterDrift = await constructPatientEvidenceManifest({
      db: context.db,
      contextSnapshot: await contextSnapshot(),
    });
    expect(
      afterDrift.snapshot.evidence.find((fact) => fact.id === disease.id),
    ).toMatchObject({ verification: "unverified" });
  });
});
