# Document Status And Upload Reliability Implementation Plan

> **Implementation status (2026-06-12):** Implemented and merged locally on
> `main` through commits `859c881`, `e7e7334`, `b6bae84`, `10d4e57`,
> `40f7067`, `c1a6fb8`, and `93ba2d1`. D1 transaction wrappers remain out of
> scope; the shipped design uses idempotency keys, guarded updates, and the
> scheduled document enqueue sweeper.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eliminate stale document status writes, make upload retries idempotent, and make failed queue enqueue recoverable by a sweeper instead of inline cleanup.

**Architecture:** Add a guarded document status transition helper and a durable upload attempt ledger. Document-worker writes become single-statement conditional updates keyed by job recency and current status, while upload creates recoverable DB state before enqueue and lets the document-worker scheduled sweep re-enqueue stranded jobs. This plan does not rely on SQL transactions; every multi-step write sequence must be safe if execution stops after any single D1 statement.

**Tech Stack:** TypeScript, Drizzle ORM, Cloudflare Workers Queues, D1 migrations, R2, Vitest.

---

## D1 Constraint

D1 transactions are not available in this repo. Do not add `BEGIN`, `COMMIT`, or transaction wrappers, and do not treat `db.batch()` as an atomic transaction. For every multi-statement workflow in this plan, write durable state in an order that is recoverable by retry or sweeper:

- A queued document job may be swept only when its R2 object exists and a `job_payment_records` row exists for `service_type = 'document_ingestion'`.
- A crash after document/job insert but before payment must not enqueue work.
- A crash after payment but before queue send must be recoverable by the sweeper.
- A crash after queue send but before bookkeeping must be safe to process at least once, with worker idempotency handling duplicate delivery.

## File Structure

- Modify `app/lib/database/schema.ts`: add `documents.statusVersion`; add `document_upload_attempts`; add queue recovery columns to `document_processing_jobs`.
- Create `drizzle/0030_document_status_upload_reliability.sql`: D1 migration for CAS/status and upload attempt ledger.
- Update `drizzle/meta/_journal.json` and add `drizzle/meta/0030_snapshot.json`.
- Create `app/lib/documents/status-machine.ts`: legal status transitions and guarded transition helpers.
- Create `tests/document-status-machine.test.ts`: transition map and SQL helper tests.
- Modify `workers/doc/index.ts`: use guarded status writes in processing, completion, failure, manual review, and supersession paths; add scheduled sweep.
- Modify `workers/doc/recovery.ts`: use the same guarded status helper.
- Modify `wrangler.doc.jsonc`: add a `*/5 * * * *` cron trigger for stranded upload enqueue recovery.
- Modify `app/lib/services/document-storage.server.ts`: accept an upload idempotency key, record upload attempts, stop deleting DB rows after enqueue failure, and leave a queued row for the sweeper.
- Modify upload routes and UI surfaces that call `uploadPatientDocument`: pass a client-generated idempotency key.
- Modify `tests/document-storage.server.test.ts`: retry and enqueue-failure coverage.
- Modify `tests/documents.binary-ingest.test.ts`: stale job cannot overwrite newer status.
- Create `tests/document-upload-sweeper.test.ts`: scheduled recovery re-enqueues DB-backed jobs.

## Task 1: Schema For Guarded Status And Upload Attempts

**Files:**
- Modify: `app/lib/database/schema.ts`
- Create: `drizzle/0030_document_status_upload_reliability.sql`
- Modify: `drizzle/meta/_journal.json`
- Create: `drizzle/meta/0030_snapshot.json`
- Modify: `tests/drizzle-meta.test.ts`

- [ ] **Step 1: Add `statusVersion` to `documents`**

In `app/lib/database/schema.ts`, add after `status`:

```ts
statusVersion: integer("status_version").notNull().default(0),
```

- [ ] **Step 2: Add recoverable enqueue columns to document jobs**

In `documentProcessingJobs`, add after `traceId`:

```ts
queueEnqueuedAt: integer("queue_enqueued_at", { mode: "timestamp" }),
queueEnqueueError: text("queue_enqueue_error"),
```

- [ ] **Step 3: Add upload attempt ledger table**

In `app/lib/database/schema.ts`, add:

```ts
export const documentUploadAttempts = sqliteTable(
  "document_upload_attempts",
  {
    id: text("id").primaryKey(),
    patientId: text("patient_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    billingUserId: text("billing_user_id").references(() => user.id, {
      onDelete: "set null",
    }),
    actorId: text("actor_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    idempotencyKey: text("idempotency_key").notNull(),
    documentId: text("document_id").references(() => documents.id, {
      onDelete: "set null",
    }),
    jobId: text("job_id").references(() => documentProcessingJobs.id, {
      onDelete: "set null",
    }),
    checksum: text("checksum"),
    storageKey: text("storage_key"),
    paymentRecordId: text("payment_record_id").references(
      () => jobPaymentRecords.id,
      { onDelete: "set null" },
    ),
    status: text("status", {
      enum: [
        "initializing",
        "binary_stored",
        "queued",
        "recovered",
        "failed",
      ],
    })
      .notNull()
      .default("initializing"),
    lastError: text("last_error"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    uniqueIndex("document_upload_attempts_patient_key_unique").on(
      table.patientId,
      table.idempotencyKey,
    ),
    index("document_upload_attempts_status_idx").on(table.status),
    index("document_upload_attempts_job_idx").on(table.jobId),
  ],
);
```

- [ ] **Step 4: Add migration SQL**

Create `drizzle/0030_document_status_upload_reliability.sql`:

```sql
ALTER TABLE `documents` ADD `status_version` integer NOT NULL DEFAULT 0;
--> statement-breakpoint
ALTER TABLE `document_processing_jobs` ADD `queue_enqueued_at` integer;
--> statement-breakpoint
ALTER TABLE `document_processing_jobs` ADD `queue_enqueue_error` text;
--> statement-breakpoint
CREATE TABLE `document_upload_attempts` (
  `id` text PRIMARY KEY NOT NULL,
  `patient_id` text NOT NULL,
  `billing_user_id` text,
  `actor_id` text NOT NULL,
  `idempotency_key` text NOT NULL,
  `document_id` text,
  `job_id` text,
  `checksum` text,
  `storage_key` text,
  `payment_record_id` text,
  `status` text DEFAULT 'initializing' NOT NULL,
  `last_error` text,
  `created_at` integer NOT NULL,
  `updated_at` integer NOT NULL,
  FOREIGN KEY (`patient_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`billing_user_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE set null,
  FOREIGN KEY (`actor_id`) REFERENCES `user`(`id`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (`document_id`) REFERENCES `documents`(`id`) ON UPDATE no action ON DELETE set null,
  FOREIGN KEY (`job_id`) REFERENCES `document_processing_jobs`(`id`) ON UPDATE no action ON DELETE set null,
  FOREIGN KEY (`payment_record_id`) REFERENCES `job_payment_records`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `document_upload_attempts_patient_key_unique`
  ON `document_upload_attempts` (`patient_id`, `idempotency_key`);
--> statement-breakpoint
CREATE INDEX `document_upload_attempts_status_idx`
  ON `document_upload_attempts` (`status`);
--> statement-breakpoint
CREATE INDEX `document_upload_attempts_job_idx`
  ON `document_upload_attempts` (`job_id`);
```

Run:

```bash
pnpm exec drizzle-kit generate
```

Expected: generated metadata includes migration `0030_document_status_upload_reliability`.

- [ ] **Step 5: Extend migration metadata test**

In `tests/drizzle-meta.test.ts`, add:

```ts
it("adds document status CAS and upload attempt recovery state", () => {
  const migration = readFileSync(
    "drizzle/0030_document_status_upload_reliability.sql",
    "utf8",
  );

  expect(migration).toContain("status_version");
  expect(migration).toContain("document_upload_attempts");
  expect(migration).toContain("queue_enqueued_at");
});
```

- [ ] **Step 6: Run migration tests**

Run:

```bash
pnpm exec vitest run tests/drizzle-meta.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add app/lib/database/schema.ts drizzle/0030_document_status_upload_reliability.sql drizzle/meta/_journal.json drizzle/meta/0030_snapshot.json tests/drizzle-meta.test.ts
git commit -m "feat: add document upload recovery state"
```

## Task 2: Explicit Status State Machine

**Files:**
- Create: `app/lib/documents/status-machine.ts`
- Create: `tests/document-status-machine.test.ts`
- Modify: `workers/doc/index.ts`
- Modify: `workers/doc/recovery.ts`

- [ ] **Step 1: Add transition contract tests**

Create `tests/document-status-machine.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  canTransitionDocumentStatus,
  DOCUMENT_STATUS_TRANSITIONS,
} from "~/lib/documents/status-machine";

describe("document status machine", () => {
  it("documents legal transitions", () => {
    expect(DOCUMENT_STATUS_TRANSITIONS).toEqual({
      pending: ["processing", "failed", "archived"],
      processing: ["ready", "manual_review", "failed", "archived"],
      ready: ["processing", "archived"],
      manual_review: ["processing", "ready", "failed", "archived"],
      failed: ["processing", "archived"],
      archived: [],
    });
  });

  it("rejects stale terminal-to-pending rewrites", () => {
    expect(canTransitionDocumentStatus("ready", "pending")).toBe(false);
    expect(canTransitionDocumentStatus("manual_review", "pending")).toBe(false);
    expect(canTransitionDocumentStatus("failed", "pending")).toBe(false);
  });
});
```

- [ ] **Step 2: Implement status machine**

Create `app/lib/documents/status-machine.ts`:

```ts
import type { documents } from "~/lib/database/schema";

export type DocumentStatus = (typeof documents.$inferSelect)["status"];

export const DOCUMENT_STATUS_TRANSITIONS = {
  pending: ["processing", "failed", "archived"],
  processing: ["ready", "manual_review", "failed", "archived"],
  ready: ["processing", "archived"],
  manual_review: ["processing", "ready", "failed", "archived"],
  failed: ["processing", "archived"],
  archived: [],
} as const satisfies Record<DocumentStatus, readonly DocumentStatus[]>;

export function canTransitionDocumentStatus(
  from: DocumentStatus,
  to: DocumentStatus,
): boolean {
  return DOCUMENT_STATUS_TRANSITIONS[from].includes(to);
}

export type DocumentStatusWrite = {
  documentId: string;
  jobId: string;
  status: Exclude<DocumentStatus, "archived">;
  now: Date;
};
```

- [ ] **Step 3: Replace blind worker status writes**

In `workers/doc/index.ts`, add a helper:

```ts
async function writeLatestDocumentStatus(
  db: ReturnType<typeof getWorkerDb>,
  input: DocumentStatusWrite,
): Promise<boolean> {
  const updated = await db
    .update(documents)
    .set({
      status: input.status,
      statusVersion: sql`${documents.statusVersion} + 1`,
      updatedAt: input.now,
    })
    .where(
      and(
        eq(documents.id, input.documentId),
        sql`not exists (
          select 1
          from document_processing_jobs newer_job
          where newer_job.document_id = ${input.documentId}
            and newer_job.queued_at > (
              select current_job.queued_at
              from document_processing_jobs current_job
              where current_job.id = ${input.jobId}
            )
        )`,
      ),
    )
    .returning({ id: documents.id });

  return updated.length > 0;
}
```

Replace the `documents.status` updates in `completeJob`, `markJobFailed`, `markJobNeedsManualReview`, and the processing-start path with `writeLatestDocumentStatus`.

- [ ] **Step 4: Stop resetting superseded documents to pending**

In `markJobSuperseded`, delete the `documents` update that sets `status: "pending"`. Leave only the job update:

```ts
await db
  .update(documentProcessingJobs)
  .set({
    status: "completed",
    currentStage: "superseded",
    lastError: `Superseded by job ${newerJobId}`,
    completedAt: now,
    updatedAt: now,
  })
  .where(eq(documentProcessingJobs.id, message.jobId));
```

This keeps the last successful document state visible until the newer job writes its own guarded state.

- [ ] **Step 5: Apply the same helper to recovery**

In `workers/doc/recovery.ts`, add the same `writeLatestDocumentStatus` helper or import a worker-local helper extracted from `workers/doc/status.ts`. Use it for recovery processing, recovery completion, manual review, and failure writes.

- [ ] **Step 6: Add stale-job regression**

In `tests/documents.binary-ingest.test.ts`, add a test that:

```ts
it("does not let an older job mark a document ready after a newer job exists", async () => {
  // Seed document with older queued job and newer queued job for same document.
  // Process the older message after the newer job exists.
  // Assert the older job completes as superseded and documents.status is not rewritten to ready.
});
```

Use the existing worker harness in the file. The final assertion must read:

```ts
expect(updatedDocument?.status).not.toBe("ready");
```

and the older job assertion must read:

```ts
expect(updatedOlderJob?.currentStage).toBe("superseded");
```

- [ ] **Step 7: Run status tests**

Run:

```bash
pnpm exec vitest run tests/document-status-machine.test.ts tests/documents.binary-ingest.test.ts tests/document-recovery.worker.test.ts
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add app/lib/documents/status-machine.ts tests/document-status-machine.test.ts workers/doc/index.ts workers/doc/recovery.ts tests/documents.binary-ingest.test.ts tests/document-recovery.worker.test.ts
git commit -m "fix: guard document status transitions"
```

## Task 3: Idempotent Upload Attempts

**Files:**
- Modify: `app/lib/services/document-storage.server.ts`
- Modify: `app/routes/api/documents.ts`
- Modify: `app/routes/api/managed-patient-upload-links.$token.documents.ts`
- Modify: document upload components that build `FormData`
- Modify: `tests/document-storage.server.test.ts`
- Modify: upload route tests that post document forms

- [ ] **Step 1: Extend service input and result**

In `UploadPatientDocumentOptions`, add:

```ts
idempotencyKey?: string | null;
```

Resolve it after the file buffer has been read and the checksum has been computed:

```ts
const uploadIdempotencyKey =
  normalizeOptionalField(idempotencyKey, 120) ??
  `checksum:${patientId}:${checksum}`;
```

The explicit client key wins; the checksum fallback preserves old callers.

- [ ] **Step 2: Insert or reuse upload attempt before payment**

Add helper functions in `app/lib/services/document-storage.server.ts`:

```ts
async function findReusableUploadAttempt(
  patientId: string,
  idempotencyKey: string,
) {
  return db.query.documentUploadAttempts.findFirst({
    where: and(
      eq(documentUploadAttempts.patientId, patientId),
      eq(documentUploadAttempts.idempotencyKey, idempotencyKey),
    ),
  });
}

async function createUploadAttempt(input: {
  patientId: string;
  billingUserId: string;
  actorId: string;
  idempotencyKey: string;
  now: Date;
}) {
  const attemptId = crypto.randomUUID();
  await db.insert(documentUploadAttempts).values({
    id: attemptId,
    patientId: input.patientId,
    billingUserId: input.billingUserId,
    actorId: input.actorId,
    idempotencyKey: input.idempotencyKey,
    status: "initializing",
    createdAt: input.now,
    updatedAt: input.now,
  });
  return attemptId;
}
```

At the start of upload after checksum resolution and before any credit reservation:

```ts
const existingAttempt = await findReusableUploadAttempt(
  patientId,
  uploadIdempotencyKey,
);
if (existingAttempt?.documentId) {
  return {
    documentId: existingAttempt.documentId,
    warnings: [...warnings],
  };
}
const uploadAttemptId = await createUploadAttempt({
  patientId,
  billingUserId: payerUserId,
  actorId,
  idempotencyKey: uploadIdempotencyKey,
  now,
});
```

- [ ] **Step 3: Use D1-safe upload write ordering**

Do not use a transaction or `db.batch()` for the upload sequence. Use this order so every partial state has a safe recovery path:

1. Store the binary in R2.
2. Mark the upload attempt `binary_stored`.
3. Insert the `documents` row.
4. Insert the `document_processing_jobs` row with `queueEnqueuedAt: null`.
5. Link the attempt to `documentId` and `jobId`.
6. Reserve payment with `processJobPayment(..., jobId, ...)`.
7. Record `paymentRecordId` on the attempt.
8. Send the queue message.
9. Mark `document_processing_jobs.queueEnqueuedAt`.
10. Mark the upload attempt `queued`.

If execution stops before step 6, there is no payment record, so the sweeper must not enqueue the job. If execution stops after step 6 and before step 8, the sweeper can re-enqueue because the R2 object, job row, and payment record all exist.

- [ ] **Step 4: Mark attempt progress during upload**

After R2 put:

```ts
await db
  .update(documentUploadAttempts)
  .set({
    checksum,
    storageKey,
    status: "binary_stored",
    updatedAt: new Date(),
  })
  .where(eq(documentUploadAttempts.id, uploadAttemptId));
```

After DB job insert:

```ts
await db
  .update(documentUploadAttempts)
  .set({
    documentId,
    jobId,
    updatedAt: new Date(),
  })
  .where(eq(documentUploadAttempts.id, uploadAttemptId));
```

Immediately after `processJobPayment` succeeds:

```ts
await db
  .update(documentUploadAttempts)
  .set({
    paymentRecordId,
    updatedAt: new Date(),
  })
  .where(eq(documentUploadAttempts.id, uploadAttemptId));
```

After successful queue send:

```ts
await db
  .update(documentProcessingJobs)
  .set({ queueEnqueuedAt: new Date(), queueEnqueueError: null })
  .where(eq(documentProcessingJobs.id, jobId));

await db
  .update(documentUploadAttempts)
  .set({ status: "queued", lastError: null, updatedAt: new Date() })
  .where(eq(documentUploadAttempts.id, uploadAttemptId));
```

- [ ] **Step 5: Do not fail the document when enqueue fails**

Replace enqueue failure cleanup with:

```ts
await db
  .update(documentProcessingJobs)
  .set({
    queueEnqueuedAt: null,
    queueEnqueueError: failure.message,
    updatedAt: new Date(),
  })
  .where(eq(documentProcessingJobs.id, jobId));

await db
  .update(documentUploadAttempts)
  .set({
    status: "binary_stored",
    lastError: failure.message,
    updatedAt: new Date(),
  })
  .where(eq(documentUploadAttempts.id, uploadAttemptId));

throw new DocumentStorageError(uploadMessages.uploadQueuedForRetry, 202);
```

Add `uploadQueuedForRetry` to the document upload action messages in `app/lib/i18n/locales/en.ts`, `app/lib/i18n/locales/zh.ts`, `app/lib/i18n/locales/zh-Hant.ts`, `app/lib/i18n/locales/es.ts`, `app/lib/i18n/locales/ms.ts`, `app/lib/i18n/locales/th.ts`, `app/lib/i18n/locales/ko.ts`, `app/lib/i18n/locales/sw.ts`, `app/lib/i18n/locales/lo.ts`, and `app/lib/i18n/locales/my.ts`.

- [ ] **Step 6: Add retry tests**

In `tests/document-storage.server.test.ts`, add:

```ts
it("returns the same document for repeated idempotency keys without a second charge", async () => {
  const { env, db } = context;
  const patientId = await seedPatient();
  const file = createPdfFile("retry.pdf");

  const first = await uploadPatientDocument({
    patientId,
    actorId: patientId,
    env,
    file,
    idempotencyKey: "upload-key-1",
  });
  const second = await uploadPatientDocument({
    patientId,
    actorId: patientId,
    env,
    file,
    idempotencyKey: "upload-key-1",
  });

  expect(second.documentId).toBe(first.documentId);
  const payments = await db.select().from(jobPaymentRecords);
  expect(payments).toHaveLength(1);
});
```

Add this second test with a queue mock that rejects:

```ts
it("keeps recoverable state when queue enqueue fails", async () => {
  const { env, db } = context;
  const patientId = await seedPatient();
  const file = createPdfFile("queue-failure.pdf");
  const originalQueue = env.DOCUMENT_QUEUE;
  env.DOCUMENT_QUEUE = {
    send: vi.fn().mockRejectedValue(new Error("queue unavailable")),
  } as unknown as Queue;

  await expect(
    uploadPatientDocument({
      patientId,
      actorId: patientId,
      env,
      file,
      idempotencyKey: "queue-failure-key",
    }),
  ).rejects.toMatchObject({ statusCode: 202 });

  env.DOCUMENT_QUEUE = originalQueue;
  const [document] = await db.select().from(documents);
  const [job] = await db.select().from(documentProcessingJobs);
  const [payment] = await db.select().from(jobPaymentRecords);
  const [attempt] = await db.select().from(documentUploadAttempts);

  expect(document?.status).toBe("pending");
  expect(job?.queueEnqueuedAt).toBeNull();
  expect(job?.queueEnqueueError).toContain("queue unavailable");
  expect(payment?.jobId).toBe(job?.id);
  expect(attempt?.status).toBe("binary_stored");
  await expect(env.R2.head(document.storageKey)).resolves.not.toBeNull();
});
```

- [ ] **Step 7: Run upload tests**

Run:

```bash
pnpm exec vitest run tests/document-storage.server.test.ts tests/api.documents.upload.proxy.test.ts tests/api.managed-patient-upload-link-documents.test.ts
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add app/lib/services/document-storage.server.ts app/routes/api/documents.ts app/routes/api/managed-patient-upload-links.\$token.documents.ts app/lib/i18n/locales tests/document-storage.server.test.ts tests/api.documents.upload.proxy.test.ts tests/api.managed-patient-upload-link-documents.test.ts
git commit -m "feat: make document uploads idempotent"
```

## Task 4: Document Queue Enqueue Sweeper And Follow-Up Recovery

**Files:**
- Modify: `workers/doc/index.ts`
- Modify: `wrangler.doc.jsonc`
- Create: `tests/document-upload-sweeper.test.ts`
- Modify: `tests/documents.binary-ingest.test.ts`

- [ ] **Step 1: Add doc-worker scheduled trigger**

In `wrangler.doc.jsonc`, add:

```json
"triggers": { "crons": ["*/5 * * * *"] },
```

- [ ] **Step 2: Add sweeper implementation**

In `workers/doc/index.ts`, add:

```ts
async function sweepUnenqueuedDocumentJobs(env: DocumentWorkerEnv) {
  const db = getWorkerDb(env);
  const queue = env.DOCUMENT_QUEUE;
  if (!queue) {
    throw new Error("DOCUMENT_QUEUE binding missing for document enqueue sweep");
  }
  const cutoff = new Date(Date.now() - 60_000);
  const jobs = await db
    .select({
      id: documentProcessingJobs.id,
      documentId: documentProcessingJobs.documentId,
      patientId: documentProcessingJobs.patientId,
      payload: documentProcessingJobs.payload,
      traceId: documentProcessingJobs.traceId,
      priority: documentProcessingJobs.priority,
      checksum: documents.checksum,
      storageKey: documents.storageKey,
      contentType: documents.contentType,
      sizeBytes: documents.sizeBytes,
      language: documents.language,
      paymentRecordId: jobPaymentRecords.id,
    })
    .from(documentProcessingJobs)
    .innerJoin(documents, eq(documents.id, documentProcessingJobs.documentId))
    .innerJoin(
      jobPaymentRecords,
      and(
        eq(jobPaymentRecords.jobId, documentProcessingJobs.id),
        eq(jobPaymentRecords.serviceType, "document_ingestion"),
      ),
    )
    .where(
      and(
        eq(documentProcessingJobs.status, "queued"),
        sql`${documentProcessingJobs.queueEnqueuedAt} is null`,
        sql`${documentProcessingJobs.updatedAt} < ${cutoff}`,
      ),
    )
    .limit(25);

  for (const job of jobs) {
    const r2 = getR2Binding(env);
    const objectHead = await r2.head(job.storageKey);
    if (!objectHead) {
      await db
        .update(documentProcessingJobs)
        .set({
          queueEnqueueError: "document binary missing during enqueue sweep",
          updatedAt: new Date(),
        })
        .where(eq(documentProcessingJobs.id, job.id));
      continue;
    }
    const payload =
      typeof job.payload === "string"
        ? (JSON.parse(job.payload) as {
            ingestStrategy?: GeminiIngestStrategy;
            checksum?: string;
            contentType?: string;
          })
        : {};
    const message = createDocumentQueueMessage({
      jobId: job.id,
      documentId: job.documentId,
      patientId: job.patientId,
      storageKey: job.storageKey,
      checksum: payload.checksum ?? job.checksum,
      checksumAlgorithm: "sha256",
      contentType: payload.contentType ?? job.contentType,
      sizeBytes: job.sizeBytes,
      ingestStrategy:
        payload.ingestStrategy ??
        resolveGeminiIngestStrategy(job.contentType) ??
        "gemini_pdf",
      priority: job.priority === "high" ? "high" : "standard",
      language: normalizeQueueLanguage(job.language),
      traceId: job.traceId ?? crypto.randomUUID(),
    });
    await enqueueDocumentMessage(queue, message);
    await db
      .update(documentProcessingJobs)
      .set({
        queueEnqueuedAt: new Date(),
        queueEnqueueError: null,
        updatedAt: new Date(),
      })
      .where(eq(documentProcessingJobs.id, job.id));
  }

  return { scanned: jobs.length };
}
```

Import `jobPaymentRecords` from `~/lib/database/schema` and `getR2Binding` from `@workers/shared/bindings` if they are not already in scope. The payment join is required because D1 can leave a queued job row behind before payment reservation; the sweeper must not process those rows.

- [ ] **Step 3: Wire scheduled handler**

In the default export from `workers/doc/index.ts`, add:

```ts
async scheduled(
  _event: ScheduledEvent,
  env: DocumentWorkerEnv,
  execution: ExecutionContext,
) {
  execution.waitUntil(sweepUnenqueuedDocumentJobs(env));
},
```

- [ ] **Step 4: Unify legacy AI follow-up enqueue failure**

In `enqueueAiFollowUp`, replace the legacy failure branch:

```ts
status: "failed",
```

with the same recoverable queued state used by runtime V2:

```ts
status: "queued",
lastError: failure.message,
queuedAt: failureTime,
startedAt: null,
completedAt: null,
updatedAt: failureTime,
```

This lets the existing AI sweeper recover both runtime paths.

- [ ] **Step 5: Add sweeper test**

Create `tests/document-upload-sweeper.test.ts` using `createTestContext`. Seed a queued document job with `queueEnqueuedAt: null` and `updatedAt` older than 60 seconds, call the worker scheduled handler, and assert `context.queues.document.drain()` contains one message for the seeded job.

- [ ] **Step 6: Run sweeper tests**

Run:

```bash
pnpm exec vitest run tests/document-upload-sweeper.test.ts tests/documents.binary-ingest.test.ts tests/workers/ai/sweeper.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add workers/doc/index.ts wrangler.doc.jsonc tests/document-upload-sweeper.test.ts tests/documents.binary-ingest.test.ts
git commit -m "fix: recover unenqueued document jobs"
```

## Final Verification

- [ ] Run:

```bash
pnpm exec vitest run tests/drizzle-meta.test.ts tests/document-status-machine.test.ts tests/document-storage.server.test.ts tests/api.documents.upload.proxy.test.ts tests/api.managed-patient-upload-link-documents.test.ts tests/documents.binary-ingest.test.ts tests/document-recovery.worker.test.ts tests/document-upload-sweeper.test.ts tests/workers/ai/sweeper.test.ts
pnpm run typecheck
pnpm run check
```

Expected: all commands pass.
