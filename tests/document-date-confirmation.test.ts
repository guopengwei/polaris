import { resolveConfirmedClinicalDate } from "@workers/doc/confirmed-clinical-date";
import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  documentInsights,
  documentProcessingJobs,
  documents,
  jobPaymentRecords,
  patientResolutionCommands,
} from "~/lib/database/schema";
import { __private__ } from "~/lib/documents/structured-extraction";
import { patientDecisionSchema } from "~/lib/patient-actions";
import { getPatientActionDetails } from "~/lib/services/patient-action-queries.server";
import { resolvePatientAction } from "~/lib/services/patient-action-resolution.server";
import { dispose, fixture } from "./utils/patient-actions-fixture";

async function seed(context: Awaited<ReturnType<typeof fixture>>) {
  const now = new Date();
  await context.db.insert(documents).values({
    id: "record-fixture",
    patientId: "patient-fixture",
    title: "Lab",
    storageKey: "lab.jpg",
    checksum: "a".repeat(64),
    contentType: "image/jpeg",
    sizeBytes: 10,
    status: "manual_review",
    uploadedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(documentProcessingJobs).values({
    id: "source",
    patientId: "patient-fixture",
    documentId: "record-fixture",
    jobType: "extraction",
    status: "needs_manual_review",
    queuedAt: now,
    updatedAt: now,
  });
  await context.db.insert(documentInsights).values({
    jobId: "source",
    documentId: "record-fixture",
    patientId: "patient-fixture",
    summary: "Existing summary",
    extractedText: "Received: 2025-09-18",
    insightMetadata: JSON.stringify({
      schemaVersion: 1,
      needsManualReview: true,
      manualReviewReason: "missing_clinical_dates",
    }),
    createdAt: now,
    updatedAt: now,
  });
}

describe("date-only confirmation", () => {
  it("validates a real date and explicit scope without requiring clinical facts or a reason", () => {
    expect(
      patientDecisionSchema.safeParse({
        type: "document_date",
        date: "2025-09-28",
        appliesToUndated: true,
      }).success,
    ).toBe(true);
    for (const input of [
      { date: "2025-02-30", appliesToUndated: true },
      { date: "2025-09-28", appliesToUndated: false },
    ])
      expect(
        patientDecisionSchema.safeParse({ type: "document_date", ...input })
          .success,
      ).toBe(false);
  });
  it("queues scoped free recovery idempotently without accepting an empty clinical review", async () => {
    const context = await fixture();
    try {
      await seed(context);
      const { issue } = await getPatientActionDetails(
        "patient-fixture",
        "patient-fixture",
        "document:record-fixture",
      );
      const input = {
        patientId: "patient-fixture",
        actorId: "patient-fixture",
        issueId: issue.id,
        expectedRevision: issue.revision,
        sourceFingerprint: issue.fingerprint,
        idempotencyKey: "date-confirm",
        decision: {
          type: "document_date",
          date: "2025-09-28",
          appliesToUndated: true,
        },
      };
      await expect(
        resolvePatientAction({
          ...input,
          actorId: "other-actor",
          idempotencyKey: "unauthorized",
        }),
      ).rejects.toMatchObject({ status: 404 });
      const result = await resolvePatientAction(input);
      expect(result.state).toBe("resuming");
      expect((await resolvePatientAction(input)).commandId).toBe(
        result.commandId,
      );
      const [doc] = await context.db.select().from(documents);
      expect(doc).toMatchObject({
        status: "pending",
        statusVersion: issue.revision + 1,
        lastResolutionCommandId: result.commandId,
      });
      expect(await context.db.select().from(documentInsights)).toHaveLength(1);
      expect(context.queues.document.drain()).toHaveLength(1);
      expect(
        await context.db.select().from(patientResolutionCommands),
      ).toHaveLength(1);
      expect(
        await context.db.select().from(documentProcessingJobs),
      ).toHaveLength(2);
      expect(
        (await context.db.select().from(jobPaymentRecords))[0],
      ).toMatchObject({ creditsCharged: 0, paymentStatus: "free_upgrade" });
      await expect(
        resolvePatientAction({
          ...input,
          decision: { ...input.decision, date: "2025-09-29" },
        }),
      ).rejects.toMatchObject({ status: 409 });
      const message = {
        jobId: `document-recovery:${result.commandId}`,
        documentId: "record-fixture",
        patientId: "patient-fixture",
      };
      expect(await resolveConfirmedClinicalDate(context.db, message)).toEqual({
        source: "manual",
        value: "2025-09-28",
      });
      expect(
        await resolveConfirmedClinicalDate(context.db, {
          ...message,
          documentId: "another",
        }),
      ).toBeNull();
      expect(
        await resolveConfirmedClinicalDate(context.db, {
          ...message,
          patientId: "another",
        }),
      ).toBeNull();
      expect(
        await resolveConfirmedClinicalDate(context.db, {
          ...message,
          jobId: "ordinary-job",
        }),
      ).toBeNull();
    } finally {
      dispose(context);
    }
  });
  it("rejects stale confirmation before it can create a recovery job", async () => {
    const context = await fixture();
    try {
      await seed(context);
      const { issue } = await getPatientActionDetails(
        "patient-fixture",
        "patient-fixture",
        "document:record-fixture",
      );
      await context.db
        .update(documents)
        .set({ statusVersion: issue.revision + 1 })
        .where(eq(documents.id, "record-fixture"));
      await expect(
        resolvePatientAction({
          patientId: "patient-fixture",
          actorId: "patient-fixture",
          issueId: issue.id,
          expectedRevision: issue.revision,
          sourceFingerprint: issue.fingerprint,
          idempotencyKey: "stale",
          decision: {
            type: "document_date",
            date: "2025-09-28",
            appliesToUndated: true,
          },
        }),
      ).rejects.toMatchObject({ status: 409 });
      expect(
        await context.db.select().from(documentProcessingJobs),
      ).toHaveLength(1);
    } finally {
      dispose(context);
    }
  });
  it("fills missing clinical dates with manual provenance and preserves supported row dates", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          { name: "Hemoglobin", value: 9.8, unit: "g/dL", date: null },
          { name: "Albumin", value: 2, unit: "g/dL", date: "2025-09-16" },
        ],
      },
      { value: "2025-09-28", source: "manual" },
      "Report date: 2025-09-16",
    );
    expect(result.labResults).toHaveLength(2);
    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-09-28",
      observedAtSource: "manual",
      observedAtConfidence: "high",
    });
    expect(result.labResults[1]).toMatchObject({
      observedAt: "2025-09-16",
      observedAtSource: "entry_date",
    });
    expect(result.dateReview.omittedLabResultsMissingDate).toBe(0);
  });
});
