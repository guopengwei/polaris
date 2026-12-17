// @vitest-environment node

import { Buffer } from "node:buffer";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { reconcileTransitionalJobPayments } from "@workers/shared/payment";
import { cleanupAbandonedUploads } from "@workers/shared/upload-intents";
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
  creditBalances,
  creditTransactions,
  documentAuditEntries,
  documentProcessingJobs,
  documents,
  documentUploadAttempts,
  jobPaymentRecords,
  user,
} from "~/lib/database/schema";
import type * as DocumentStorageModule from "~/lib/services/document-storage.server";
import { loseAcknowledgement } from "./utils/lost-d1-ack";
import { createTestContext } from "./utils/test-env";

const CREATION_FAULTS = [
  {
    label: "document insert",
    trigger: "upload_document_insert_fail",
    error: "upload-document-insert-fail",
    sql: `
      create trigger upload_document_insert_fail
      before insert on documents
      begin
        select raise(abort, 'upload-document-insert-fail');
      end;
    `,
  },
  {
    label: "processing-job insert",
    trigger: "upload_job_insert_fail",
    error: "upload-job-insert-fail",
    sql: `
      create trigger upload_job_insert_fail
      before insert on document_processing_jobs
      begin
        select raise(abort, 'upload-job-insert-fail');
      end;
    `,
  },
  {
    label: "audit insert",
    trigger: "upload_audit_insert_fail",
    error: "upload-audit-insert-fail",
    sql: `
      create trigger upload_audit_insert_fail
      before insert on document_audit_entries
      begin
        select raise(abort, 'upload-audit-insert-fail');
      end;
    `,
  },
  {
    label: "attempt linkage",
    trigger: "upload_attempt_link_fail",
    error: "upload-attempt-link-fail",
    sql: `
      create trigger upload_attempt_link_fail
      before update of document_id on document_upload_attempts
      when new.document_id is not null and new.status = 'binary_stored'
      begin
        select raise(abort, 'upload-attempt-link-fail');
      end;
    `,
  },
] as const;

describe("document upload saga atomicity", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  let uploadPatientDocument: typeof DocumentStorageModule.uploadPatientDocument;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: unknown;
  };

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
    runtime.__CLOUDFLARE_ENV__ = context.env;
    ({ uploadPatientDocument } = await import(
      "~/lib/services/document-storage.server"
    ));
  });

  beforeEach(async () => {
    vi.restoreAllMocks();
    context.env.FREE_TRIAL_CREDITS = "200";
    await dropFaultTriggers();
    await context.db.delete(documentUploadAttempts).run();
    await context.db.delete(jobPaymentRecords).run();
    await context.db.delete(documentAuditEntries).run();
    await context.db.delete(documentProcessingJobs).run();
    await context.db.delete(documents).run();
    await context.db.delete(creditTransactions).run();
    await context.db.delete(creditBalances).run();
    await context.db.delete(user).run();
    context.queues.document.drain();
  });

  afterAll(async () => {
    await dropFaultTriggers();
    delete runtime.__CLOUDFLARE_ENV__;
    context?.dispose();
  });

  it.each(CREATION_FAULTS)(
    "rolls back every row and R2 for a failed $label",
    async ({ trigger, error, sql }) => {
      const patientId = await seedPatient();
      const idempotencyKey = `creation-fault-${trigger}`;
      const r2Put = vi.spyOn(context.env.R2, "put");
      await context.env.DB.exec(sql);

      try {
        await expect(
          uploadPatientDocument({
            patientId,
            actorId: patientId,
            env: context.env,
            file: createPdfFile("creation-fault.pdf"),
            idempotencyKey,
          }),
        ).rejects.toThrow(error);
      } finally {
        await context.env.DB.exec(`drop trigger if exists ${trigger}`);
      }

      const storageKey = getStoredR2Key(r2Put);
      r2Put.mockRestore();
      await expectFailedUploadWasCleaned({
        patientId,
        idempotencyKey,
        storageKey,
        error,
      });

      const retry = await uploadPatientDocument({
        patientId,
        actorId: patientId,
        env: context.env,
        file: createPdfFile("creation-fault.pdf"),
        idempotencyKey,
      });
      expect(retry.documentId).toEqual(expect.any(String));
      expect(context.queues.document.drain()).toHaveLength(1);
    },
  );

  it("compensates when eligibility becomes a payment denial", async () => {
    const patientId = await seedPatient();
    const idempotencyKey = "payment-denied-after-create";
    const r2Put = vi.spyOn(context.env.R2, "put");
    await context.env.DB.exec(`
      create trigger upload_payment_denied
      before insert on credit_transactions
      when new.service_type = 'document_ingestion'
      begin
        update credit_balances
        set free_trial_used = 200, balance = 0
        where user_id = new.user_id;
      end;
    `);

    try {
      await expect(
        uploadPatientDocument({
          patientId,
          actorId: patientId,
          env: context.env,
          file: createPdfFile("payment-denied.pdf"),
          idempotencyKey,
        }),
      ).rejects.toMatchObject({
        name: "PaymentRequiredError",
        reason: "insufficient_credits",
      });
    } finally {
      await context.env.DB.exec("drop trigger if exists upload_payment_denied");
    }

    const storageKey = getStoredR2Key(r2Put);
    r2Put.mockRestore();
    await expectFailedUploadWasCleaned({
      patientId,
      idempotencyKey,
      storageKey,
      error: "Payment required: insufficient_credits",
    });

    await context.env.DB.exec(`
      update credit_balances
      set free_trial_used = 0
      where user_id = '${patientId}'
    `);
    const retry = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env: context.env,
      file: createPdfFile("payment-denied.pdf"),
      idempotencyKey,
    });
    expect(retry.documentId).toEqual(expect.any(String));
  });

  it("cleans up the upload and reconciles a thrown reservation before retry", async () => {
    const patientId = await seedPatient();
    const idempotencyKey = "payment-reservation-throw";
    const r2Put = vi.spyOn(context.env.R2, "put");
    await context.env.DB.exec(`
      create trigger upload_payment_reservation_fail
      before insert on credit_transactions
      when new.service_type = 'document_ingestion'
      begin
        select raise(abort, 'upload-payment-reservation-fail');
      end;
    `);

    try {
      await expect(
        uploadPatientDocument({
          patientId,
          actorId: patientId,
          env: context.env,
          file: createPdfFile("payment-throw.pdf"),
          idempotencyKey,
        }),
      ).rejects.toThrow("upload-payment-reservation-fail");
    } finally {
      await context.env.DB.exec(
        "drop trigger if exists upload_payment_reservation_fail",
      );
    }

    const storageKey = getStoredR2Key(r2Put);
    r2Put.mockRestore();
    await expectFailedUploadWasCleaned({
      patientId,
      idempotencyKey,
      storageKey,
      error: "upload-payment-reservation-fail",
    });
    expect(await context.db.select().from(jobPaymentRecords)).toMatchObject([
      { paymentStatus: "reserving" },
    ]);
    expect(await context.db.select().from(creditTransactions)).toHaveLength(0);
    expect(await reconcileTransitionalJobPayments(context.db, new Date())).toBe(
      1,
    );
    expect(await context.db.select().from(jobPaymentRecords)).toMatchObject([
      { paymentStatus: "reservation_failed" },
    ]);
    expect(await context.db.select().from(creditTransactions)).toHaveLength(0);

    const retry = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env: context.env,
      file: createPdfFile("payment-throw.pdf"),
      idempotencyKey,
    });
    expect(retry.documentId).toEqual(expect.any(String));
  });

  it("refunds a reservation when attaching its payment record fails", async () => {
    const patientId = await seedPatient();
    const idempotencyKey = "payment-attach-fault";
    const r2Put = vi.spyOn(context.env.R2, "put");
    await context.env.DB.exec(`
      create trigger upload_payment_attach_fail
      before update of payment_record_id on document_upload_attempts
      when new.payment_record_id is not null and new.status = 'binary_stored'
      begin
        select raise(abort, 'upload-payment-attach-fail');
      end;
    `);

    try {
      await expect(
        uploadPatientDocument({
          patientId,
          actorId: patientId,
          env: context.env,
          file: createPdfFile("payment-attach.pdf"),
          idempotencyKey,
        }),
      ).rejects.toThrow("Failed query");
    } finally {
      await context.env.DB.exec(
        "drop trigger if exists upload_payment_attach_fail",
      );
    }

    const storageKey = getStoredR2Key(r2Put);
    r2Put.mockRestore();
    await expectFailedUploadWasCleaned({
      patientId,
      idempotencyKey,
      storageKey,
      error: "Failed query",
    });
    const [payment] = await context.db.select().from(jobPaymentRecords);
    expect(payment?.paymentStatus).toBe("refunded");
    const wallet = await context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, patientId),
    });
    expect(wallet).toMatchObject({
      freeTrialUsed: 0,
      balance: 0,
      reservedBalance: 0,
    });

    const retry = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env: context.env,
      file: createPdfFile("payment-attach.pdf"),
      idempotencyKey,
    });
    expect(retry.documentId).toEqual(expect.any(String));
  });

  it("records and clears an R2 cleanup that must be retried", async () => {
    const patientId = await seedPatient();
    const idempotencyKey = "r2-cleanup-retry";
    const r2Put = vi.spyOn(context.env.R2, "put");
    const r2Delete = vi
      .spyOn(context.env.R2, "delete")
      .mockRejectedValueOnce(new Error("r2-delete-unavailable"));
    await context.env.DB.exec(`
      create trigger upload_payment_reservation_fail
      before insert on credit_transactions
      when new.service_type = 'document_ingestion'
      begin
        select raise(abort, 'upload-payment-reservation-fail');
      end;
    `);

    try {
      await expect(
        uploadPatientDocument({
          patientId,
          actorId: patientId,
          env: context.env,
          file: createPdfFile("r2-cleanup.pdf"),
          idempotencyKey,
        }),
      ).rejects.toThrow("upload-payment-reservation-fail");
    } finally {
      await context.env.DB.exec(
        "drop trigger if exists upload_payment_reservation_fail",
      );
    }

    const staleStorageKey = getStoredR2Key(r2Put);
    r2Put.mockRestore();
    r2Delete.mockRestore();
    expect(await context.db.select().from(documents)).toHaveLength(0);
    const [attempt] = await context.db.select().from(documentUploadAttempts);
    expect(attempt).toMatchObject({
      status: "failed",
      documentId: null,
      jobId: null,
      checksum: expect.any(String),
      storageKey: staleStorageKey,
    });
    expect(attempt?.lastError).toContain("r2_cleanup_pending");
    expect(await context.env.R2.head(staleStorageKey)).not.toBeNull();

    const retry = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env: context.env,
      file: createPdfFile("r2-cleanup.pdf"),
      idempotencyKey,
    });
    expect(retry.documentId).toEqual(expect.any(String));
    expect(await context.env.R2.head(staleStorageKey)).toBeNull();
  });

  it("retains a retry-safe terminal state when deletion compensation fails", async () => {
    const patientId = await seedPatient();
    const idempotencyKey = "terminal-compensation-fallback";
    const r2Put = vi.spyOn(context.env.R2, "put");
    await context.env.DB.exec(`
      create trigger upload_payment_reservation_fail
      before insert on credit_transactions
      when new.service_type = 'document_ingestion'
      begin
        select raise(abort, 'upload-payment-reservation-fail');
      end;
      create trigger upload_compensation_delete_fail
      before delete on documents
      begin
        select raise(abort, 'upload-compensation-delete-fail');
      end;
    `);

    try {
      await expect(
        uploadPatientDocument({
          patientId,
          actorId: patientId,
          env: context.env,
          file: createPdfFile("terminal-fallback.pdf"),
          idempotencyKey,
        }),
      ).rejects.toThrow("upload-payment-reservation-fail");
    } finally {
      await context.env.DB.exec(`
        drop trigger if exists upload_payment_reservation_fail;
        drop trigger if exists upload_compensation_delete_fail;
      `);
    }

    const storageKey = getStoredR2Key(r2Put);
    r2Put.mockRestore();
    const [failedDocument] = await context.db.select().from(documents);
    const [failedJob] = await context.db.select().from(documentProcessingJobs);
    const [failedAttempt] = await context.db
      .select()
      .from(documentUploadAttempts);
    expect(failedDocument).toMatchObject({
      status: "failed",
      storageKey,
    });
    expect(failedDocument?.checksum).toMatch(/^[a-f0-9]{64}$/);
    expect(failedDocument?.checksum).not.toBe(failedAttempt?.checksum);
    expect(failedJob).toMatchObject({
      status: "canceled",
      documentId: failedDocument?.id,
    });
    expect(failedAttempt).toMatchObject({
      status: "failed",
      documentId: failedDocument?.id,
      jobId: failedJob?.id,
      storageKey,
    });
    expect(await context.env.R2.head(storageKey)).not.toBeNull();
    expect(context.queues.document.drain()).toHaveLength(0);

    const retry = await uploadPatientDocument({
      patientId,
      actorId: patientId,
      env: context.env,
      file: createPdfFile("terminal-fallback.pdf"),
      idempotencyKey,
    });
    expect(retry.documentId).not.toBe(failedDocument?.id);
    const allDocuments = await context.db.select().from(documents);
    expect(allDocuments).toHaveLength(2);
    expect(
      allDocuments.filter((document) => document.status === "failed"),
    ).toHaveLength(1);
    expect(
      allDocuments.filter((document) => document.status === "pending"),
    ).toHaveLength(1);
  });

  it("publishes with a single D1 statement and requires a guarded durable intent", () => {
    const migration = readFileSync(
      "drizzle/0103_publication_receipts.sql",
      "utf8",
    ).toLowerCase();
    const source = readFileSync(
      "app/lib/services/document-storage.server.ts",
      "utf8",
    );
    const creationPath = source.slice(
      source.indexOf("async function persistUploadCreation"),
      source.indexOf("async function findUploadPaymentRecordId"),
    );
    expect(creationPath).toContain("INSERT INTO publish_document_upload");
    expect(creationPath).not.toMatch(
      /\.batch\s*\(|db\.transaction|\bBEGIN\b/iu,
    );
    expect(migration).toContain("insert into documents");
    expect(migration).toContain("insert into document_processing_jobs");
    expect(migration).toContain("insert into document_audit_entries");
    expect(migration).toContain("update document_upload_attempts");
    expect(migration).toContain("document_upload_intent_changed");
  });

  it("persists the intent before R2 and reads an exact receipt after a lost D1 reply", async () => {
    const patientId = await seedPatient();
    const request = {
      patientId,
      actorId: patientId,
      idempotencyKey: "lost",
      file: createPdfFile("lost.pdf"),
      env: context.env,
    };
    const put = context.env.R2.put.bind(context.env.R2);
    const r2 = vi
      .spyOn(context.env.R2, "put")
      .mockImplementation(async (key, value, options) => {
        const [attempt] = await context.db
          .select()
          .from(documentUploadAttempts);
        expect(attempt).toMatchObject({
          storageKey: key,
          status: "initializing",
          checksum: expect.any(String),
        });
        expect(await context.db.select().from(documents)).toHaveLength(0);
        return (await put(key, value, options)) as R2Object;
      });
    const ack = loseAcknowledgement(
      context.env.DB,
      /INSERT INTO publish_document_upload/u,
    );
    try {
      const first = await uploadPatientDocument(request);
      expect(ack.lost).toHaveBeenCalledOnce();
      expect(await uploadPatientDocument(request)).toEqual(first);
      expect(r2).toHaveBeenCalledOnce();
      expect(await context.db.select().from(documents)).toHaveLength(1);
      expect(
        await context.db.select().from(documentProcessingJobs),
      ).toHaveLength(1);
      expect(await context.db.select().from(documentAuditEntries)).toHaveLength(
        1,
      );
      expect(await context.db.select().from(jobPaymentRecords)).toHaveLength(1);
      expect(context.queues.document.drain()).toHaveLength(1);
    } finally {
      ack.restore();
      r2.mockRestore();
    }
  });

  it("retires interrupted intents with or without an object, then permits only the original replay", async () => {
    const patientId = await seedPatient();
    const request = {
      patientId,
      actorId: patientId,
      idempotencyKey: "interrupted",
      file: createPdfFile("interrupted.pdf"),
      env: context.env,
    };
    const firstPut = vi
      .spyOn(context.env.R2, "put")
      .mockRejectedValueOnce(new Error("interrupted"));
    await expect(uploadPatientDocument(request)).rejects.toThrow("interrupted");
    const key = getStoredR2Key(firstPut);
    firstPut.mockRestore();
    const stale = new Date(Date.now() - 2 * 60 * 60_000);
    for (const written of [false, true]) {
      await context.db.update(documentUploadAttempts).set({
        status: "initializing",
        storageKey: key,
        checksum: "known",
        updatedAt: stale,
      });
      if (written) await context.env.R2.put(key, "synthetic");
      expect(
        await cleanupAbandonedUploads(context.env.DB, context.env.R2),
      ).toBe(1);
      expect(await context.env.R2.head(key)).toBeNull();
    }
    await expect(
      uploadPatientDocument({ ...request, title: "changed" }),
    ).rejects.toMatchObject({ statusCode: 409 });
    await uploadPatientDocument(request);
    expect(context.queues.document.drain()).toHaveLength(1);
    expect(
      await cleanupAbandonedUploads(
        context.env.DB,
        context.env.R2,
        new Date(Date.now() + 24 * 60 * 60_000),
      ),
    ).toBe(0);
  });

  async function seedPatient(): Promise<string> {
    const patientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values({
      id: patientId,
      name: "Upload Atomicity Patient",
      email: `${patientId}@example.com`,
      emailVerified: true,
      image: null,
      role: "patient",
      preferredLanguage: "en",
      isProxy: false,
      proxyOwnerId: null,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    return patientId;
  }

  async function expectFailedUploadWasCleaned(input: {
    patientId: string;
    idempotencyKey: string;
    storageKey: string;
    error: string;
  }): Promise<void> {
    expect(await context.db.select().from(documents)).toHaveLength(0);
    expect(await context.db.select().from(documentProcessingJobs)).toHaveLength(
      0,
    );
    expect(await context.db.select().from(documentAuditEntries)).toHaveLength(
      0,
    );
    const attempts = await context.db
      .select()
      .from(documentUploadAttempts)
      .where(eq(documentUploadAttempts.patientId, input.patientId));
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({
      idempotencyKey: input.idempotencyKey,
      documentId: null,
      jobId: null,
      checksum: null,
      storageKey: null,
      status: "failed",
    });
    expect(attempts[0]?.lastError).toContain(input.error);
    expect(await context.env.R2.head(input.storageKey)).toBeNull();
    expect(context.queues.document.drain()).toHaveLength(0);
  }

  async function dropFaultTriggers(): Promise<void> {
    await context.env.DB.exec(`
      drop trigger if exists upload_document_insert_fail;
      drop trigger if exists upload_job_insert_fail;
      drop trigger if exists upload_audit_insert_fail;
      drop trigger if exists upload_attempt_link_fail;
      drop trigger if exists upload_payment_reservation_fail;
      drop trigger if exists upload_payment_attach_fail;
      drop trigger if exists upload_compensation_delete_fail;
    `);
  }
});

function getStoredR2Key(spy: ReturnType<typeof vi.spyOn>): string {
  const key = spy.mock.calls[0]?.[0];
  if (typeof key !== "string") {
    throw new Error("expected document upload to write an R2 object");
  }
  return key;
}

function createPdfFile(filename: string): File {
  const header = new Uint8Array([
    0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3,
    0xcf, 0xd3, 0x0a,
  ]);
  const body = Buffer.from("Polaris atomic upload body");
  const bytes = new Uint8Array(header.length + body.length);
  bytes.set(header, 0);
  bytes.set(body, header.length);
  return new TestFile(bytes, filename, "application/pdf") as unknown as File;
}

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
