import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { MEDICATION_RECONCILIATION_NOT_ASSESSED_CONTEXT } from "~/lib/clinical/medication-reconciliation";
import {
  documentEntities,
  documentInsights,
  documentProcessingJobs,
  documents,
  user,
} from "~/lib/database/schema";
import { ensureLatestSnapshot } from "~/lib/services/patient-context.server";

import { createTestContext } from "./utils/test-env";

describe("medication reconciliation clinical safety boundary", () => {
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

  it("omits bare historical medication entities and marks assessment unavailable", async () => {
    const now = new Date("2026-08-08T12:00:00.000Z");
    const patientId = randomUUID();
    const reviewerId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();

    await context.db.insert(user).values([
      {
        id: patientId,
        name: "Medication Safety Patient",
        email: `${patientId}@example.com`,
        emailVerified: true,
        role: "patient",
        banned: false,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: reviewerId,
        name: "Licensed Oncologist",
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
    await context.db.insert(documents).values({
      id: documentId,
      patientId,
      title: "Historical medication record",
      documentType: "clinical_note",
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
      summary: "A historical clinical note was reviewed.",
      reviewedAt: now,
      reviewedBy: reviewerId,
      insightMetadata: JSON.stringify({
        clinicalVerification: {
          status: "clinician_verified",
          scope: "source_fact_by_fact",
          version: 1,
        },
      }),
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentEntities).values([
      {
        id: randomUUID(),
        documentId,
        patientId,
        jobId,
        entityType: "diagnosis",
        value: "Colon adenocarcinoma",
        metadata: JSON.stringify({ source: "structured_extraction" }),
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        documentId,
        patientId,
        jobId,
        entityType: "medication",
        value: "Warfarin 5 mg",
        metadata: JSON.stringify({ source: "structured_extraction" }),
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const snapshot = await ensureLatestSnapshot(context.db, patientId, {
      language: "en",
    });

    expect(snapshot?.summary).toContain("Colon adenocarcinoma");
    expect(snapshot?.summary).not.toContain("Warfarin 5 mg");
    expect(snapshot?.summary).not.toContain("Medications: Not reported");
    expect(snapshot?.summary).toContain(
      MEDICATION_RECONCILIATION_NOT_ASSESSED_CONTEXT,
    );
  });
});
