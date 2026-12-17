import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  biomarkerResults,
  documentAuditEntries,
  documentProcessingJobs,
  documents,
  documentUploadAttempts,
  jobPaymentRecords,
  timelineEvents,
  user,
} from "~/lib/database/schema";
import type * as DocumentStorageModule from "~/lib/services/document-storage.server";

import { createTestContext } from "./utils/test-env";

describe("document storage service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let uploadPatientDocument: typeof DocumentStorageModule.uploadPatientDocument;
  let updatePatientDocumentMetadata: typeof DocumentStorageModule.updatePatientDocumentMetadata;
  let deletePatientDocument: typeof DocumentStorageModule.deletePatientDocument;
  let DocumentStorageError: typeof DocumentStorageModule.DocumentStorageError;

  beforeAll(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
    const module = await import("~/lib/services/document-storage.server");
    uploadPatientDocument = module.uploadPatientDocument;
    updatePatientDocumentMetadata = module.updatePatientDocumentMetadata;
    deletePatientDocument = module.deletePatientDocument;
    DocumentStorageError = module.DocumentStorageError;
  });

  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  beforeEach(async () => {
    const { db, queues } = context;
    await db.delete(documentUploadAttempts).run();
    await db.delete(jobPaymentRecords).run();
    await db.delete(documentAuditEntries).run();
    await db.delete(documentProcessingJobs).run();
    await db.delete(documents).run();
    queues.document.drain();
  });

  it("uploads document, stores binary, and enqueues processing job", async () => {
    const { env, db, queues } = context;
    const patientId = await seedPatient();
    const file = createPdfFile("scan.pdf");

    const result = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file,
      title: "MRI report",
    });

    expect(result.documentId).toBeDefined();
    const storedDocument = await db.query.documents.findFirst({
      where: (fields, { eq }) => eq(fields.id, result.documentId),
    });
    expect(storedDocument).toBeDefined();
    expect(storedDocument?.storageKey).toBe(
      `documents/${storedDocument?.patientId}/${storedDocument?.id}`,
    );
    const queuedJobs = queues.document.drain();
    expect(queuedJobs).toHaveLength(1);
    // biome-ignore lint/style/noNonNullAssertion: checked by toBeDefined above
    const r2Object = await env.R2.head(storedDocument!.storageKey);
    expect(r2Object).not.toBeNull();
  });

  it("reuses the same document for repeated fallback checksum uploads", async () => {
    const { env, db, queues } = context;
    const patientId = await seedPatient();
    const file = createPdfFile("report.pdf");
    const first = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file,
    });

    const second = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file,
    });

    expect(second.documentId).toBe(first.documentId);
    const paymentRecords = await db
      .select()
      .from(jobPaymentRecords)
      .where(eq(jobPaymentRecords.userId, patientId));
    expect(paymentRecords).toHaveLength(1);
    expect(queues.document.drain()).toHaveLength(1);
  });

  it("reuses the same document for repeated explicit idempotency keys", async () => {
    const { env, db, queues } = context;
    const patientId = await seedPatient();
    const idempotencyKey = "upload-session-1";

    const first = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file: createPdfFile("first-name.pdf"),
      idempotencyKey,
    });
    const second = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file: createPdfFile("retry-name.pdf"),
      idempotencyKey,
    });

    expect(second.documentId).toBe(first.documentId);
    const paymentRecords = await db
      .select()
      .from(jobPaymentRecords)
      .where(eq(jobPaymentRecords.userId, patientId));
    expect(paymentRecords).toHaveLength(1);
    const uploadAttempts = await db
      .select()
      .from(documentUploadAttempts)
      .where(eq(documentUploadAttempts.patientId, patientId));
    expect(uploadAttempts).toHaveLength(1);
    expect(queues.document.drain()).toHaveLength(1);
  });

  it("rejects changed bytes, actor or payer before replaying a receipt", async () => {
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();
    const original = {
      env: context.env,
      patientId,
      actorId: patientId,
      idempotencyKey: "fixed",
      file: createPdfFile("report.pdf"),
    };
    const receipt = await uploadPatientDocument(original);
    const different = new TestFile(
      new TextEncoder().encode("%PDF-1.4 changed"),
      "report.pdf",
      "application/pdf",
    ) as unknown as File;
    for (const change of [
      { file: different },
      { actorId: caregiverId },
      { billingUserId: caregiverId },
      { title: "different" },
    ]) {
      await expect(
        uploadPatientDocument({ ...original, ...change }),
      ).rejects.toMatchObject({
        statusCode: 409,
        metadata: { code: "upload_key_conflict" },
      });
    }
    expect(await uploadPatientDocument(original)).toEqual(receipt);
    expect(context.queues.document.drain()).toHaveLength(1);
    expect(await context.db.select().from(jobPaymentRecords)).toHaveLength(1);
  });

  it("keeps recoverable state when queue enqueue fails after payment", async () => {
    const { env, db, queues } = context;
    const patientId = await seedPatient();
    const originalQueue = (env as typeof env & { DOCUMENT_QUEUE: Queue })
      .DOCUMENT_QUEUE;
    const failingQueue = {
      metrics: originalQueue.metrics.bind(originalQueue),
      send: vi.fn().mockRejectedValue(new Error("queue offline")),
      sendBatch: originalQueue.sendBatch.bind(originalQueue),
    } as unknown as Queue;
    (env as typeof env & { DOCUMENT_QUEUE: Queue }).DOCUMENT_QUEUE =
      failingQueue;

    try {
      await expect(
        uploadPatientDocument({
          patientId,
          actorId: patientId,
          env,
          file: createPdfFile("queued-for-retry.pdf"),
          idempotencyKey: "retry-after-queue-failure",
        }),
      ).rejects.toMatchObject({
        statusCode: 202,
        message:
          "Document uploaded, but processing could not start yet. We will retry automatically.",
      });
    } finally {
      (env as typeof env & { DOCUMENT_QUEUE: Queue }).DOCUMENT_QUEUE =
        originalQueue;
    }

    const [storedDocument] = await db.select().from(documents);
    expect(storedDocument?.status).toBe("pending");
    const r2Object = await env.R2.head(storedDocument?.storageKey ?? "");
    expect(r2Object).not.toBeNull();

    const [job] = await db.select().from(documentProcessingJobs);
    expect(job).toMatchObject({
      documentId: storedDocument?.id,
      status: "queued",
      queueEnqueuedAt: null,
      queueEnqueueError: "queue offline",
      lastError: null,
    });

    const [attempt] = await db.select().from(documentUploadAttempts);
    expect(attempt).toMatchObject({
      patientId,
      documentId: storedDocument?.id,
      jobId: job?.id,
      status: "binary_stored",
      lastError: "queue offline",
    });
    expect(attempt?.storageKey).toBe(storedDocument?.storageKey);
    expect(attempt?.checksum).toBe(storedDocument?.checksum);
    expect(attempt?.paymentRecordId).toEqual(expect.any(String));

    const paymentRecords = await db.select().from(jobPaymentRecords);
    expect(paymentRecords).toHaveLength(1);
    expect(paymentRecords[0]?.jobId).toBe(job?.id);
    expect(queues.document.drain()).toHaveLength(0);
  });

  it("keeps idempotent retry pending after a recoverable enqueue failure", async () => {
    const { env, db, queues } = context;
    const patientId = await seedPatient();
    const idempotencyKey = "retry-pending-after-queue-failure";
    const originalQueue = (env as typeof env & { DOCUMENT_QUEUE: Queue })
      .DOCUMENT_QUEUE;
    const failingQueue = {
      metrics: originalQueue.metrics.bind(originalQueue),
      send: vi.fn().mockRejectedValue(new Error("queue offline")),
      sendBatch: originalQueue.sendBatch.bind(originalQueue),
    } as unknown as Queue;
    (env as typeof env & { DOCUMENT_QUEUE: Queue }).DOCUMENT_QUEUE =
      failingQueue;

    try {
      await expect(
        uploadPatientDocument({
          patientId,
          actorId: patientId,
          env,
          file: createPdfFile("queued-for-retry.pdf"),
          idempotencyKey,
        }),
      ).rejects.toMatchObject({
        statusCode: 202,
      });
    } finally {
      (env as typeof env & { DOCUMENT_QUEUE: Queue }).DOCUMENT_QUEUE =
        originalQueue;
    }

    await expect(
      uploadPatientDocument({
        patientId,
        actorId: patientId,
        env,
        file: createPdfFile("queued-for-retry.pdf"),
        idempotencyKey,
      }),
    ).rejects.toMatchObject({
      statusCode: 202,
      message:
        "Document uploaded, but processing could not start yet. We will retry automatically.",
    });

    const attempts = await db.select().from(documentUploadAttempts);
    const jobs = await db.select().from(documentProcessingJobs);
    const paymentRecords = await db.select().from(jobPaymentRecords);

    expect(attempts).toHaveLength(1);
    expect(jobs).toHaveLength(1);
    expect(jobs[0]?.queueEnqueuedAt).toBeNull();
    expect(paymentRecords).toHaveLength(1);
    expect(queues.document.drain()).toHaveLength(0);
  });

  it("charges the billing user when provided for proxy uploads", async () => {
    const { env, db } = context;
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();
    const file = createPdfFile("proxy-upload.pdf");

    await uploadPatientDocument({
      patientId,
      billingUserId: caregiverId,
      actorId: caregiverId,
      userRole: "caregiver_support",
      env,
      file,
    });

    const caregiverPaymentRecords = await db
      .select()
      .from(jobPaymentRecords)
      .where(eq(jobPaymentRecords.userId, caregiverId));
    expect(caregiverPaymentRecords.length).toBeGreaterThan(0);

    const patientPaymentRecords = await db
      .select()
      .from(jobPaymentRecords)
      .where(eq(jobPaymentRecords.userId, patientId));
    expect(patientPaymentRecords).toHaveLength(0);
  });

  it("persists public upload link metadata on uploaded documents", async () => {
    const { env, db, queues } = context;
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();
    const r2Put = vi.spyOn(env.R2, "put");

    const result = await uploadPatientDocument({
      patientId,
      billingUserId: caregiverId,
      actorId: null,
      userRole: "caregiver_support",
      env,
      file: createPdfFile("scan.pdf"),
      title: "scan.pdf",
      documentType: "application/pdf",
      sourceType: "patient_upload_link",
      sourceMetadata: {
        uploadLinkId: "link-1",
        uploadSubmissionId: "submission-1",
        submissionPrincipal: "anonymous_upload_link",
        agreementVersion: "patient-upload-link-v1",
        agreementAcceptedAt: "2026-04-30T00:00:00.000Z",
      },
    });

    const document = await db.query.documents.findFirst({
      where: (fields, { eq }) => eq(fields.id, result.documentId),
    });
    expect(document?.sourceType).toBe("patient_upload_link");
    expect(document?.uploadedBy).toBeNull();
    expect(JSON.parse(document?.metadata ?? "{}")).toMatchObject({
      schemaVersion: 1,
      originalFileName: "scan.pdf",
      uploadLinkId: "link-1",
      uploadSubmissionId: "submission-1",
      submissionPrincipal: "anonymous_upload_link",
      agreementVersion: "patient-upload-link-v1",
      agreementAcceptedAt: "2026-04-30T00:00:00.000Z",
    });

    const [attempt] = await db
      .select()
      .from(documentUploadAttempts)
      .where(eq(documentUploadAttempts.documentId, result.documentId));
    expect(attempt).toMatchObject({
      billingUserId: caregiverId,
      actorId: null,
    });

    expect(r2Put).toHaveBeenCalledWith(
      expect.any(String),
      expect.anything(),
      expect.objectContaining({
        customMetadata: expect.objectContaining({
          uploadedBy: "anonymous_upload_link",
        }),
      }),
    );

    const [queueMessage] = queues.document.drain() as Array<{
      metadata?: Record<string, unknown>;
    }>;
    expect(queueMessage?.metadata).toMatchObject({
      sourceType: "patient_upload_link",
      uploadLinkId: "link-1",
      uploadSubmissionId: "submission-1",
      submissionPrincipal: "anonymous_upload_link",
      agreementVersion: "patient-upload-link-v1",
    });
  });

  it("updates metadata and records audit entry", async () => {
    const { env, db } = context;
    const patientId = await seedPatient();
    const file = createPdfFile("initial.pdf");
    const { documentId } = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file,
    });

    await updatePatientDocumentMetadata({
      patientId,
      documentId,
      actorId: patientId,
      title: "Updated title",
      documentType: "lab_result",
    });

    const updated = await db.query.documents.findFirst({
      where: (fields, { eq }) => eq(fields.id, documentId),
    });
    expect(updated?.title).toBe("Updated title");
    expect(updated?.documentType).toBe("lab_result");
    const auditEntries = await db
      .select()
      .from(documentAuditEntries)
      .where(eq(documentAuditEntries.documentId, documentId));
    expect(
      auditEntries.some((entry) => entry.action === "metadata_update"),
    ).toBe(true);
  });

  it("updates document metadata without asserting dates for clinical rows", async () => {
    const { env, db } = context;
    const patientId = await seedPatient();
    const file = createPdfFile("dated.pdf");
    const { documentId } = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file,
    });

    const now = new Date();
    await db.insert(timelineEvents).values({
      id: randomUUID(),
      patientId,
      documentId,
      sourceJobId: null,
      eventType: "test",
      eventDate: "2024-12-01",
      title: "Prior date event",
      description: "",
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(biomarkerResults).values({
      id: randomUUID(),
      patientId,
      documentId,
      sourceJobId: null,
      biomarker: "CA 19-9",
      resultType: "numeric",
      value: 20,
      stringValue: null,
      unit: "U/mL",
      referenceMin: null,
      referenceMax: null,
      isFlagged: false,
      observedAt: "2024-12-01",
      createdAt: now,
      updatedAt: now,
    });

    await updatePatientDocumentMetadata({
      patientId,
      documentId,
      actorId: patientId,
      documentDate: "2025-02-14",
    });

    const updatedDocument = await db.query.documents.findFirst({
      where: (fields, { eq }) => eq(fields.id, documentId),
    });
    expect(updatedDocument?.documentDate).toBe("2025-02-14");
    expect(updatedDocument?.documentDateSource).toBe("manual");
    expect(updatedDocument?.documentDateConfidence).toBe("high");
    expect(updatedDocument?.documentDateNote).toBe(
      "User-confirmed document date",
    );

    const timeline = await db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));
    expect(timeline[0]?.eventDate).toBe("2024-12-01");
    expect(timeline[0]?.eventDateSource).toBe("legacy_unknown");
    expect(timeline[0]?.eventDateConfidence).toBe("unknown");
    expect(timeline[0]?.eventDateNote).toBeNull();

    const biomarkers = await db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));
    expect(biomarkers[0]?.observedAt).toBe("2024-12-01");
    expect(biomarkers[0]?.observedAtSource).toBe("legacy_unknown");
    expect(biomarkers[0]?.observedAtConfidence).toBe("unknown");
    expect(biomarkers[0]?.observedAtNote).toBeNull();
  });

  it("confirms document metadata without promoting upload-date row evidence", async () => {
    const { env, db } = context;
    const patientId = await seedPatient();
    const { documentId } = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file: createPdfFile("fallback-date.pdf"),
    });

    const now = new Date();
    await db
      .update(documents)
      .set({
        documentDate: "2026-03-09",
        documentDateSource: "upload_date",
        documentDateConfidence: "low",
        documentDateNote: "Upload fallback date",
        updatedAt: now,
      })
      .where(eq(documents.id, documentId));

    await db.insert(timelineEvents).values({
      id: randomUUID(),
      patientId,
      documentId,
      sourceJobId: null,
      eventType: "fallback",
      eventDate: "2026-03-09",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: "Upload fallback date",
      title: "Upload fallback timeline",
      description: "",
      metadata: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(biomarkerResults).values({
      id: randomUUID(),
      patientId,
      documentId,
      sourceJobId: null,
      biomarker: "CEA",
      resultType: "numeric",
      value: 8,
      stringValue: null,
      unit: "ng/mL",
      referenceMin: null,
      referenceMax: null,
      isFlagged: false,
      observedAt: "2026-03-09",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: "Upload fallback date",
      createdAt: now,
      updatedAt: now,
    });

    await updatePatientDocumentMetadata({
      patientId,
      documentId,
      actorId: patientId,
      documentDate: "2026-03-09",
    });

    const updatedDocument = await db.query.documents.findFirst({
      where: (fields, { eq }) => eq(fields.id, documentId),
    });
    expect(updatedDocument?.documentDate).toBe("2026-03-09");
    expect(updatedDocument?.documentDateSource).toBe("manual");
    expect(updatedDocument?.documentDateConfidence).toBe("high");
    expect(updatedDocument?.documentDateNote).toBe(
      "User-confirmed document date",
    );

    const timeline = await db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));
    expect(timeline[0]?.eventDate).toBe("2026-03-09");
    expect(timeline[0]?.eventDateSource).toBe("upload_date");
    expect(timeline[0]?.eventDateConfidence).toBe("low");
    expect(timeline[0]?.eventDateNote).toBe("Upload fallback date");

    const biomarkers = await db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));
    expect(biomarkers[0]?.observedAt).toBe("2026-03-09");
    expect(biomarkers[0]?.observedAtSource).toBe("upload_date");
    expect(biomarkers[0]?.observedAtConfidence).toBe("low");
    expect(biomarkers[0]?.observedAtNote).toBe("Upload fallback date");
  });

  it("clears document metadata while preserving row-level date history", async () => {
    const { env, db } = context;
    const patientId = await seedPatient();
    const { documentId } = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file: createPdfFile("clear-date.pdf"),
    });

    const now = new Date();
    await db
      .update(documents)
      .set({
        documentDate: "2025-02-14",
        documentDateSource: "manual",
        documentDateConfidence: "high",
        documentDateNote: "User-confirmed document date",
        updatedAt: now,
      })
      .where(eq(documents.id, documentId));

    await db.insert(timelineEvents).values([
      {
        id: randomUUID(),
        patientId,
        documentId,
        sourceJobId: null,
        eventType: "manual-dependent",
        eventDate: "2025-02-14",
        eventDateSource: "document_date",
        eventDateConfidence: "high",
        eventDateNote: "Document-level date",
        title: "Document date timeline",
        description: "",
        metadata: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        patientId,
        documentId,
        sourceJobId: null,
        eventType: "upload-dependent",
        eventDate: "2025-02-15",
        eventDateSource: "upload_date",
        eventDateConfidence: "low",
        eventDateNote: "Upload fallback",
        title: "Upload date timeline",
        description: "",
        metadata: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        patientId,
        documentId,
        sourceJobId: null,
        eventType: "entry-preserved",
        eventDate: "2025-02-16",
        eventDateSource: "entry_date",
        eventDateConfidence: "high",
        eventDateNote: "Explicit entry date",
        title: "Entry date timeline",
        description: "",
        metadata: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await db.insert(biomarkerResults).values([
      {
        id: randomUUID(),
        patientId,
        documentId,
        sourceJobId: null,
        biomarker: "CA 19-9",
        resultType: "numeric",
        value: 20,
        stringValue: null,
        unit: "U/mL",
        referenceMin: null,
        referenceMax: null,
        isFlagged: false,
        observedAt: "2025-02-14",
        observedAtSource: "manual",
        observedAtConfidence: "high",
        observedAtNote: "Manual document date",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        patientId,
        documentId,
        sourceJobId: null,
        biomarker: "CEA",
        resultType: "numeric",
        value: 8,
        stringValue: null,
        unit: "ng/mL",
        referenceMin: null,
        referenceMax: null,
        isFlagged: false,
        observedAt: "2025-02-15",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: "Upload fallback",
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        patientId,
        documentId,
        sourceJobId: null,
        biomarker: "AFP",
        resultType: "numeric",
        value: 4,
        stringValue: null,
        unit: "ng/mL",
        referenceMin: null,
        referenceMax: null,
        isFlagged: false,
        observedAt: "2025-02-16",
        observedAtSource: "title_date",
        observedAtConfidence: "medium",
        observedAtNote: "Title date",
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await updatePatientDocumentMetadata({
      patientId,
      documentId,
      actorId: patientId,
      documentDate: null,
    });

    const updatedDocument = await db.query.documents.findFirst({
      where: (fields, { eq }) => eq(fields.id, documentId),
    });
    expect(updatedDocument?.documentDate).toBeNull();
    expect(updatedDocument?.documentDateSource).toBeNull();
    expect(updatedDocument?.documentDateConfidence).toBeNull();
    expect(updatedDocument?.documentDateNote).toBeNull();

    const updatedTimeline = await db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.documentId, documentId));
    const timelineByTitle = new Map(
      updatedTimeline.map((event) => [event.title, event]),
    );

    expect(timelineByTitle.get("Document date timeline")).toMatchObject({
      eventDate: "2025-02-14",
      eventDateSource: "document_date",
      eventDateConfidence: "high",
      eventDateNote: "Document-level date",
    });
    expect(timelineByTitle.get("Upload date timeline")).toMatchObject({
      eventDate: "2025-02-15",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: "Upload fallback",
    });
    expect(timelineByTitle.get("Entry date timeline")).toMatchObject({
      eventDate: "2025-02-16",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: "Explicit entry date",
    });

    const updatedBiomarkers = await db
      .select()
      .from(biomarkerResults)
      .where(eq(biomarkerResults.documentId, documentId));
    const biomarkerByName = new Map(
      updatedBiomarkers.map((result) => [result.biomarker, result]),
    );

    expect(biomarkerByName.get("CA 19-9")).toMatchObject({
      observedAt: "2025-02-14",
      observedAtSource: "manual",
      observedAtConfidence: "high",
      observedAtNote: "Manual document date",
    });
    expect(biomarkerByName.get("CEA")).toMatchObject({
      observedAt: "2025-02-15",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: "Upload fallback",
    });
    expect(biomarkerByName.get("AFP")).toMatchObject({
      observedAt: "2025-02-16",
      observedAtSource: "title_date",
      observedAtConfidence: "medium",
      observedAtNote: "Title date",
    });
  });

  it("rejects invalid document date format", async () => {
    const { env } = context;
    const patientId = await seedPatient();
    const file = createPdfFile("invalid-date.pdf");
    const { documentId } = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file,
    });

    await expect(
      updatePatientDocumentMetadata({
        patientId,
        documentId,
        actorId: patientId,
        documentDate: "02/14/2025",
      }),
    ).rejects.toBeInstanceOf(DocumentStorageError);
  });

  it("excludes a document while retaining its source artifacts", async () => {
    const { env, db } = context;
    const patientId = await seedPatient();
    const file = createPdfFile("delete.pdf");
    const { documentId } = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file,
    });
    const stored = await db.query.documents.findFirst({
      where: (fields, { eq }) => eq(fields.id, documentId),
    });
    expect(stored).toBeDefined();

    await deletePatientDocument({ patientId, documentId, env });
    const deleted = await db.query.documents.findFirst({
      where: (fields, { eq }) => eq(fields.id, documentId),
    });
    expect(deleted).toMatchObject({ status: "archived" });
    // biome-ignore lint/style/noNonNullAssertion: checked by toBeDefined above
    const binary = await env.R2.head(stored!.storageKey);
    expect(binary).not.toBeNull();
  });

  async function seedPatient() {
    const { db } = context;
    const patientId = randomUUID();
    const now = new Date();
    await db.insert(user).values({
      id: patientId,
      name: "Test Patient",
      email: `${patientId}@example.com`,
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    return patientId;
  }

  async function seedCaregiver() {
    const { db } = context;
    const caregiverId = randomUUID();
    const now = new Date();
    await db.insert(user).values({
      id: caregiverId,
      name: "Test Caregiver",
      email: `${caregiverId}@example.com`,
      emailVerified: true,
      image: null,
      role: "caregiver_support",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    return caregiverId;
  }

  function createPdfFile(filename: string): File {
    const header = new Uint8Array([
      0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3,
      0xcf, 0xd3, 0x0a,
    ]);
    const body = Buffer.from("Polaris document body");
    const bytes = new Uint8Array(header.length + body.length);
    bytes.set(header, 0);
    bytes.set(body, header.length);
    return new TestFile(bytes, filename, "application/pdf") as unknown as File;
  }
});

class TestFile {
  constructor(
    private readonly bytes: Uint8Array,
    public readonly name: string,
    public readonly type: string,
  ) {}

  get size() {
    return this.bytes.byteLength;
  }

  async arrayBuffer() {
    return this.bytes.slice().buffer;
  }

  slice(start: number, end: number) {
    return new TestFile(this.bytes.subarray(start, end), this.name, this.type);
  }
}
