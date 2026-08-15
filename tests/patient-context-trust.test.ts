import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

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

describe("patient context latest-extraction inclusion", () => {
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

  it("includes the latest successful extraction without requiring approval", async () => {
    const now = new Date("2026-08-08T12:00:00.000Z");
    const patientId = randomUUID();
    const documentId = randomUUID();
    const jobId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      name: "Context Patient",
      email: `${patientId}@example.com`,
      emailVerified: true,
      role: "patient",
      banned: false,
      createdAt: now,
      updatedAt: now,
    });
    await context.db.insert(patientProfiles).values({
      patientId,
      dateOfBirth: "1980-01-01",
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

    const snapshot = await ensureLatestSnapshot(context.db, patientId, {
      language: "en",
    });
    expect(snapshot?.documentCount).toBe(1);
    expect(snapshot?.summary).toContain("Hallucinated cancer diagnosis");
    expect(snapshot?.summary).toContain("Unsafe dose recommendation");
    expect(snapshot?.summary).toContain("AI LAB");
    expect(snapshot?.summary).toContain("AI-derived treatment event");
  });
});
