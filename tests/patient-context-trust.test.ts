import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  biomarkerResults,
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientProfiles,
  timelineEvents,
  user,
} from "~/lib/database/schema";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";

import { createTestContext } from "./utils/test-env";

describe("patient context clinical trust boundary", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context.dispose();
  });

  it("excludes AI-extracted clinical facts until a verified clinician reviews them", async () => {
    const now = new Date("2026-08-08T12:00:00.000Z");
    const patientId = randomUUID();
    const reviewerId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();

    await context.db.insert(user).values([
      {
        id: patientId,
        name: "Context Patient",
        email: `${patientId}@example.com`,
        emailVerified: true,
        role: "patient",
        banned: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: reviewerId,
        name: "Verified Oncologist",
        email: `${reviewerId}@example.com`,
        emailVerified: true,
        role: "caregiver_oncologist",
        isProfessional: true,
        professionalGrantedAt: now,
        banned: false,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    await context.db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Verified profile diagnosis",
      diagnosisStage: "Stage II",
      dateOfBirth: "1980-01-01",
      careFacility: "Identifying Cancer Center",
      oncologyLead: "Dr. Identifying Name",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      title: "AI extracted report",
      documentType: "lab_report",
      sourceType: "upload",
      storageKey: `documents/${documentId}.pdf`,
      checksum: randomUUID().replaceAll("-", ""),
      contentType: "application/pdf",
      sizeBytes: 1024,
      language: "en",
      status: "ready",
      priority: "standard",
      version: 1,
      uploadedBy: patientId,
      uploadedAt: now,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentProcessingJobs).values({
      id: jobId,
      documentId,
      patientId,
      jobType: "ingest",
      status: "completed",
      priority: "standard",
      attempts: 1,
      maxAttempts: 5,
      traceId: randomUUID(),
      queuedAt: now,
      startedAt: now,
      completedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId,
      documentId,
      patientId,
      summary: "Hallucinated cancer diagnosis",
      clinicalImplications: "Unsafe dose recommendation",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentEntities).values({
      id: randomUUID(),
      documentId,
      patientId,
      jobId,
      entityType: "diagnosis",
      value: "Hallucinated cancer diagnosis",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(biomarkerResults).values({
      id: randomUUID(),
      patientId,
      documentId,
      sourceJobId: jobId,
      biomarker: "AI LAB",
      resultType: "numeric",
      value: 42,
      unit: "mg/L",
      referenceMin: 0,
      referenceMax: 10,
      isFlagged: true,
      observedAt: "2026-08-01",
      observedAtSource: "document_date",
      observedAtConfidence: "high",
      category: "other_relevant",
      relevanceReasons: "[]",
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(timelineEvents).values({
      id: randomUUID(),
      patientId,
      documentId,
      sourceJobId: jobId,
      eventType: "treatment",
      eventDate: "2026-08-01",
      eventDateSource: "document_date",
      eventDateConfidence: "high",
      title: "AI-derived treatment event",
      description: "Unverified event",
      createdAt: now,
      updatedAt: now,
    });

    const unreviewed = await ensureLatestSnapshot(context.db, patientId, {
      language: "en",
    });
    expect(unreviewed?.summary).not.toContain("Hallucinated cancer diagnosis");
    expect(unreviewed?.summary).not.toContain("Unsafe dose recommendation");
    expect(unreviewed?.summary).not.toContain("AI LAB");
    expect(unreviewed?.summary).not.toContain("AI-derived treatment event");

    await context.db
      .update(documentInsights)
      .set({
        reviewedAt: now,
        reviewedBy: reviewerId,
        insightMetadata: JSON.stringify({
          clinicalVerification: {
            status: "clinician_verified",
            scope: "source_fact_by_fact",
            version: 1,
          },
        }),
        updatedAt: now,
      })
      .where(eq(documentInsights.jobId, jobId));

    const reviewed = await ensureLatestSnapshot(context.db, patientId, {
      language: "en",
    });
    expect(reviewed?.summary).toContain("Hallucinated cancer diagnosis");
    expect(reviewed?.summary).toContain("Unsafe dose recommendation");
    expect(reviewed?.summary).toContain("AI LAB");
    expect(reviewed?.summary).toContain("AI-derived treatment event");
    expect(reviewed?.summary).toContain("Verified profile diagnosis");
    expect(reviewed?.summary).toContain("Stage II");
    expect(reviewed?.summary).not.toContain("1980-01-01");
    expect(reviewed?.summary).not.toContain("Identifying Cancer Center");
    expect(reviewed?.summary).not.toContain("Dr. Identifying Name");
    expect(reviewed?.inputHash).toBe(await sha256Hex(reviewed?.summary ?? ""));
    expect(JSON.parse(reviewed?.metadata ?? "{}")).toMatchObject({
      inferencePayloadHash: reviewed?.inputHash,
      truncation: { truncated: false },
    });
  });

  it("prioritizes safety context and records every bounded-payload truncation", async () => {
    const now = new Date("2026-08-08T12:00:00.000Z");
    const patientId = randomUUID();
    await context.db.insert(user).values({
      id: patientId,
      name: "Large Context Patient",
      email: patientId + "@example.com",
      emailVerified: true,
      role: "patient",
      banned: false,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientProfiles).values({
      patientId,
      primaryDiagnosis: "Large context diagnosis",
      createdAt: now,
      updatedAt: now,
    });

    const rows = Array.from({ length: 50 }, (_, index) => ({
      id: randomUUID(),
      patientId,
      biomarker: "MARKER " + index,
      resultType: "numeric" as const,
      value: index,
      unit: "mg/L",
      isFlagged: index === 0,
      observedAt: "2026-08-01",
      observedAtSource: "manual_entry" as const,
      observedAtConfidence: "high" as const,
      category: "other_relevant" as const,
      relevanceReasons: JSON.stringify([
        "R" + index + " " + "x".repeat(700),
      ]),
      createdAt: now,
      updatedAt: now,
    }));
    for (let index = 0; index < rows.length; index += 20) {
      await context.db
        .insert(biomarkerResults)
        .values(rows.slice(index, index + 20));
    }

    const snapshot = await ensureLatestSnapshot(context.db, patientId, {
      language: "en",
    });
    expect(snapshot?.summary.length).toBeLessThanOrEqual(24_000);
    expect(snapshot?.summary).toContain("[CONTEXT_TRUNCATED");
    expect(snapshot?.summary).toContain("## Medication Reconciliation Safety");
    expect(
      snapshot?.summary.indexOf("## Medication Reconciliation Safety") ?? -1,
    ).toBeLessThan(snapshot?.summary.indexOf("## Lab Results") ?? -1);
    expect(snapshot?.inputHash).toBe(await sha256Hex(snapshot?.summary ?? ""));
    expect(JSON.parse(snapshot?.metadata ?? "{}")).toMatchObject({
      inferencePayloadHash: snapshot?.inputHash,
      truncation: {
        truncated: true,
        partialSection: "lab_results",
      },
    });
  });
});
