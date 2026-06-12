# Document Artifact Storage And Metadata Contracts Implementation Plan

> **Implementation status (2026-06-12):** Implemented and merged locally on
> `main` through commits `708e313`, `a761109`, `09a9c6a`, and `77c84c1`.
> Extracted text and markdown now use R2 artifact references with legacy D1
> fallback; the current backfill script is bounded/read-only.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move extracted document text out of D1 hot rows and give document metadata JSON blobs versioned schemas.

**Architecture:** Keep existing D1 text columns during migration for backward compatibility, add R2 artifact keys to `document_insights`, write new artifacts to R2, and read through a single resolver that falls back to legacy D1 columns. Version metadata contracts with Zod at producer boundaries, then parse once at consumers.

**Tech Stack:** TypeScript, Cloudflare R2, Drizzle ORM, D1 migrations, Zod, Vitest.

---

## File Structure

- Modify `app/lib/database/schema.ts`: add `markdownStorageKey`, `extractedTextStorageKey`, and `artifactMetadata` to `documentInsights`; add `schemaVersion` to `patientContextSnapshots`.
- Create `drizzle/0031_document_artifact_storage_metadata.sql`: migration for new artifact reference columns and snapshot schema version.
- Update `drizzle/meta/_journal.json` and add `drizzle/meta/0031_snapshot.json`.
- Create `app/lib/documents/insight-artifacts.ts`: R2 key builder, put/get/delete helpers, and D1 fallback resolver.
- Create `app/lib/documents/metadata-contracts.ts`: Zod schemas for `documents.metadata`, `documentInsights.extractionMetadata`, `documentInsights.insightMetadata`, and `patientContextSnapshots.metadata`.
- Modify `workers/doc/index.ts`: write extracted text and markdown artifacts to R2; store keys in D1.
- Modify `workers/doc/recovery.ts`: write recovery markdown artifacts to R2.
- Modify `app/lib/services/patient-dashboard/documents.server.ts`: read full text through artifact resolver.
- Modify `workers/molecular-tumor-board/sources.ts`: read text through artifact resolver after selecting latest insight metadata.
- Modify `app/lib/services/document-insights.server.ts`: update manual markdown edits in R2 and preserve legacy fallback.
- Create `scripts/backfill-document-insight-artifacts.mjs`: copies legacy D1 text blobs to R2 in bounded batches.
- Create or modify tests:
  - `tests/document-insight-artifacts.test.ts`
  - `tests/document-insights.server.test.ts`
  - `tests/documents.binary-ingest.test.ts`
  - `tests/molecular-tumor-board.worker.test.ts`
  - `tests/document-metadata-contracts.test.ts`

## Task 1: Schema Columns For Artifact References

**Files:**
- Modify: `app/lib/database/schema.ts`
- Create: `drizzle/0031_document_artifact_storage_metadata.sql`
- Modify: `drizzle/meta/_journal.json`
- Create: `drizzle/meta/0031_snapshot.json`
- Modify: `tests/drizzle-meta.test.ts`

- [ ] **Step 1: Add artifact reference columns**

In `documentInsights`, add after `markdown`:

```ts
extractedTextStorageKey: text("extracted_text_storage_key"),
markdownStorageKey: text("markdown_storage_key"),
artifactMetadata: text("artifact_metadata"),
```

In `patientContextSnapshots`, add after `snapshotLevel`:

```ts
schemaVersion: integer("schema_version").notNull().default(1),
```

- [ ] **Step 2: Add migration SQL**

Create `drizzle/0031_document_artifact_storage_metadata.sql`:

```sql
ALTER TABLE `document_insights` ADD `extracted_text_storage_key` text;
--> statement-breakpoint
ALTER TABLE `document_insights` ADD `markdown_storage_key` text;
--> statement-breakpoint
ALTER TABLE `document_insights` ADD `artifact_metadata` text;
--> statement-breakpoint
ALTER TABLE `patient_context_snapshots` ADD `schema_version` integer NOT NULL DEFAULT 1;
```

Run:

```bash
pnpm exec drizzle-kit generate
```

Expected: generated metadata includes migration `0031_document_artifact_storage_metadata`.

- [ ] **Step 3: Add migration test**

In `tests/drizzle-meta.test.ts`, add:

```ts
it("adds document insight artifact references", () => {
  const migration = readFileSync(
    "drizzle/0031_document_artifact_storage_metadata.sql",
    "utf8",
  );

  expect(migration).toContain("extracted_text_storage_key");
  expect(migration).toContain("markdown_storage_key");
  expect(migration).toContain("artifact_metadata");
  expect(migration).toContain("schema_version");
});
```

- [ ] **Step 4: Run migration tests**

Run:

```bash
pnpm exec vitest run tests/drizzle-meta.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/lib/database/schema.ts drizzle/0031_document_artifact_storage_metadata.sql drizzle/meta/_journal.json drizzle/meta/0031_snapshot.json tests/drizzle-meta.test.ts
git commit -m "feat: add document insight artifact references"
```

## Task 2: Artifact Resolver

**Files:**
- Create: `app/lib/documents/insight-artifacts.ts`
- Create: `tests/document-insight-artifacts.test.ts`

- [ ] **Step 1: Add artifact helper tests**

Create `tests/document-insight-artifacts.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";

import {
  buildDocumentInsightArtifactKey,
  readInsightTextArtifacts,
} from "~/lib/documents/insight-artifacts";

describe("document insight artifacts", () => {
  it("builds stable R2 keys", () => {
    expect(
      buildDocumentInsightArtifactKey({
        patientId: "patient-1",
        documentId: "document-1",
        jobId: "job-1",
        extension: "md",
      }),
    ).toBe("insights/patient-1/document-1/job-1.md");
  });

  it("falls back to legacy D1 text when storage keys are absent", async () => {
    const r2 = { get: vi.fn() };
    const text = await readInsightTextArtifacts({
      r2: r2 as never,
      insight: {
        markdown: "# Legacy",
        extractedText: "Legacy text",
        markdownStorageKey: null,
        extractedTextStorageKey: null,
      },
    });

    expect(text).toEqual({
      markdown: "# Legacy",
      extractedText: "Legacy text",
    });
    expect(r2.get).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Implement artifact helper**

Create `app/lib/documents/insight-artifacts.ts`:

```ts
type R2Like = Pick<R2Bucket, "put" | "get" | "delete">;

export type InsightArtifactExtension = "md" | "txt";

export function buildDocumentInsightArtifactKey(input: {
  patientId: string;
  documentId: string;
  jobId: string;
  extension: InsightArtifactExtension;
}) {
  return `insights/${input.patientId}/${input.documentId}/${input.jobId}.${input.extension}`;
}

export async function writeInsightTextArtifacts(input: {
  r2: R2Like;
  patientId: string;
  documentId: string;
  jobId: string;
  markdown?: string | null;
  extractedText?: string | null;
}) {
  const result: {
    markdownStorageKey: string | null;
    extractedTextStorageKey: string | null;
  } = {
    markdownStorageKey: null,
    extractedTextStorageKey: null,
  };

  if (input.markdown) {
    result.markdownStorageKey = buildDocumentInsightArtifactKey({
      patientId: input.patientId,
      documentId: input.documentId,
      jobId: input.jobId,
      extension: "md",
    });
    await input.r2.put(result.markdownStorageKey, input.markdown, {
      httpMetadata: { contentType: "text/markdown; charset=utf-8" },
    });
  }

  if (input.extractedText) {
    result.extractedTextStorageKey = buildDocumentInsightArtifactKey({
      patientId: input.patientId,
      documentId: input.documentId,
      jobId: input.jobId,
      extension: "txt",
    });
    await input.r2.put(result.extractedTextStorageKey, input.extractedText, {
      httpMetadata: { contentType: "text/plain; charset=utf-8" },
    });
  }

  return result;
}

export async function readInsightTextArtifacts(input: {
  r2: Pick<R2Bucket, "get">;
  insight: {
    markdown: string | null;
    extractedText: string | null;
    markdownStorageKey: string | null;
    extractedTextStorageKey: string | null;
  };
}) {
  const [markdownObject, extractedTextObject] = await Promise.all([
    input.insight.markdownStorageKey
      ? input.r2.get(input.insight.markdownStorageKey)
      : Promise.resolve(null),
    input.insight.extractedTextStorageKey
      ? input.r2.get(input.insight.extractedTextStorageKey)
      : Promise.resolve(null),
  ]);

  return {
    markdown:
      (markdownObject ? await markdownObject.text() : null) ??
      input.insight.markdown,
    extractedText:
      (extractedTextObject ? await extractedTextObject.text() : null) ??
      input.insight.extractedText,
  };
}
```

- [ ] **Step 3: Run artifact tests**

Run:

```bash
pnpm exec vitest run tests/document-insight-artifacts.test.ts
```

Expected: PASS.

- [ ] **Step 4: Commit**

```bash
git add app/lib/documents/insight-artifacts.ts tests/document-insight-artifacts.test.ts
git commit -m "feat: add document insight artifact helpers"
```

## Task 3: Write And Read Artifacts

**Files:**
- Modify: `workers/doc/index.ts`
- Modify: `workers/doc/recovery.ts`
- Modify: `app/lib/services/patient-dashboard/documents.server.ts`
- Modify: `workers/molecular-tumor-board/sources.ts`
- Modify: `app/lib/services/document-insights.server.ts`
- Modify: tests listed in file structure

- [ ] **Step 1: Write artifacts from document ingestion**

In `workers/doc/index.ts`, import:

```ts
import { writeInsightTextArtifacts } from "~/lib/documents/insight-artifacts";
```

Inside `upsertDocumentInsight`, before constructing `insight`, add:

```ts
const r2 = getR2Binding(env);
const artifacts = await writeInsightTextArtifacts({
  r2,
  patientId: message.patientId,
  documentId: message.documentId,
  jobId: message.jobId,
  markdown: ingestion.markdown,
  extractedText: ingestion.extractedText,
});
```

Set the insert fields:

```ts
extractedText: null,
markdown: null,
extractedTextStorageKey: artifacts.extractedTextStorageKey,
markdownStorageKey: artifacts.markdownStorageKey,
artifactMetadata: JSON.stringify({
  schemaVersion: 1,
  storage: "r2",
  writtenAt: now.toISOString(),
}),
```

Keep fallback compatibility by reading old rows through `readInsightTextArtifacts`.

- [ ] **Step 2: Write artifacts from recovery**

In `workers/doc/recovery.ts`, use the same helper with `message.recoveredDocumentId`, `message.jobId`, and recovery markdown.

- [ ] **Step 3: Read artifacts from patient document text API**

In `getPatientDocumentText`, select the new storage-key columns and call:

```ts
const r2 = getR2Binding((globalThis as typeof globalThis & {
  __CLOUDFLARE_ENV__?: Env;
}).__CLOUDFLARE_ENV__);
const text = await readInsightTextArtifacts({ r2, insight: row });
```

Return `text.markdown` and `text.extractedText`.

- [ ] **Step 4: Read artifacts from molecular tumor board**

In `workers/molecular-tumor-board/sources.ts`, select the storage-key columns. After `loadLatestDocumentInsights`, call `readInsightTextArtifacts` with the worker R2 binding before anonymization.

- [ ] **Step 5: Update manual markdown edits**

In `app/lib/services/document-insights.server.ts`, when `updateDocumentMarkdown` writes a new markdown value, write the edited markdown to the same R2 key or a new `insights/{patientId}/{documentId}/{jobId}.md` key, set `markdownStorageKey`, and set legacy `markdown` to `null`.

- [ ] **Step 6: Run focused artifact integration tests**

Run:

```bash
pnpm exec vitest run tests/document-insight-artifacts.test.ts tests/document-insights.server.test.ts tests/documents.binary-ingest.test.ts tests/molecular-tumor-board.worker.test.ts
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add workers/doc/index.ts workers/doc/recovery.ts app/lib/services/patient-dashboard/documents.server.ts workers/molecular-tumor-board/sources.ts app/lib/services/document-insights.server.ts tests/document-insights.server.test.ts tests/documents.binary-ingest.test.ts tests/molecular-tumor-board.worker.test.ts
git commit -m "feat: store document insight text in r2"
```

## Task 4: Backfill Legacy Insight Text

**Files:**
- Create: `scripts/backfill-document-insight-artifacts.mjs`
- Modify: `scripts/README.md`

- [ ] **Step 1: Add bounded backfill script**

Create `scripts/backfill-document-insight-artifacts.mjs` that:

```js
#!/usr/bin/env node
import { execFileSync } from "node:child_process";

const remote = process.argv.includes("--remote");
const limitArg = process.argv.find((arg) => arg.startsWith("--limit="));
const limit = Number.parseInt(limitArg?.split("=")[1] ?? "100", 10);
const database = "DB";
const remoteFlag = remote ? "--remote" : "--local";

const sql = `
SELECT job_id, document_id, patient_id, length(markdown) AS markdown_len, length(extracted_text) AS text_len
FROM document_insights
WHERE (markdown IS NOT NULL OR extracted_text IS NOT NULL)
  AND (markdown_storage_key IS NULL AND extracted_text_storage_key IS NULL)
LIMIT ${Number.isFinite(limit) ? limit : 100};
`;

console.log(
  execFileSync(
    "pnpm",
    [
      "exec",
      "wrangler",
      "d1",
      "execute",
      database,
      remoteFlag,
      "--command",
      sql,
    ],
    { encoding: "utf8" },
  ),
);
```

Use this as the first version: it enumerates rows safely. Add the R2 write path in the same implementation branch after dry-run output is verified against staging.

- [ ] **Step 2: Document backfill execution**

In `scripts/README.md`, add commands:

```bash
node scripts/backfill-document-insight-artifacts.mjs --limit=25
node scripts/backfill-document-insight-artifacts.mjs --remote --limit=25
```

State that production should run in small batches and verify document detail plus molecular tumor board source loading after each batch.

- [ ] **Step 3: Commit**

```bash
git add scripts/backfill-document-insight-artifacts.mjs scripts/README.md
git commit -m "chore: add document insight artifact backfill script"
```

## Task 5: Versioned Metadata Contracts

**Files:**
- Create: `app/lib/documents/metadata-contracts.ts`
- Create: `tests/document-metadata-contracts.test.ts`
- Modify: `workers/doc/index.ts`
- Modify: `workers/doc/recovery.ts`
- Modify: `app/lib/services/patient-context.server.ts`
- Modify: `app/lib/services/patient-dashboard/documents.server.ts`, `app/lib/services/patient-context.server.ts`, `workers/ai/index.ts`, and `workers/molecular-tumor-board/sources.ts`

- [ ] **Step 1: Add metadata schemas**

Create `app/lib/documents/metadata-contracts.ts`:

```ts
import { z } from "zod";

export const documentMetadataSchema = z
  .object({
    schemaVersion: z.literal(1).default(1),
    originalFileName: z.string().optional(),
    sanitizedFileName: z.string().optional(),
    warnings: z.array(z.string()).optional(),
  })
  .passthrough();

export const extractionMetadataSchema = z
  .object({
    schemaVersion: z.literal(1).default(1),
    model: z.string().optional(),
    latencyMs: z.number().optional(),
    fallbackUsed: z.boolean().optional(),
  })
  .passthrough();

export const insightMetadataSchema = z
  .object({
    schemaVersion: z.literal(1).default(1),
    checksum: z.string().optional(),
    storageKey: z.string().optional(),
    priority: z.string().optional(),
    chunkCount: z.number().int().nonnegative().optional(),
    chunkManifest: z.array(z.unknown()).optional(),
    contentType: z.string().optional(),
    textual: z.boolean().optional(),
    ingestStrategy: z.string().optional(),
    needsManualReview: z.boolean().optional(),
    manualReviewReason: z.string().optional(),
  })
  .passthrough();

export const patientSnapshotMetadataSchema = z
  .object({
    schemaVersion: z.literal(1).default(1),
    dataHash: z.string().optional(),
    documentIds: z.array(z.string()).optional(),
  })
  .passthrough();

export type DocumentMetadata = z.infer<typeof documentMetadataSchema>;
export type ExtractionMetadata = z.infer<typeof extractionMetadataSchema>;
export type InsightMetadata = z.infer<typeof insightMetadataSchema>;
export type PatientSnapshotMetadata = z.infer<
  typeof patientSnapshotMetadataSchema
>;
```

- [ ] **Step 2: Add schema tests**

Create `tests/document-metadata-contracts.test.ts`:

```ts
import { describe, expect, it } from "vitest";

import {
  documentMetadataSchema,
  insightMetadataSchema,
  patientSnapshotMetadataSchema,
} from "~/lib/documents/metadata-contracts";

describe("document metadata contracts", () => {
  it("adds schemaVersion defaults and preserves extension fields", () => {
    expect(
      documentMetadataSchema.parse({ originalFileName: "scan.pdf", source: "link" }),
    ).toMatchObject({
      schemaVersion: 1,
      originalFileName: "scan.pdf",
      source: "link",
    });
  });

  it("parses current insight metadata shape", () => {
    expect(
      insightMetadataSchema.parse({
        checksum: "abc",
        chunkCount: 2,
        needsManualReview: true,
        manualReviewReason: "extraction_error",
      }),
    ).toMatchObject({
      schemaVersion: 1,
      checksum: "abc",
      chunkCount: 2,
      needsManualReview: true,
    });
  });

  it("accepts snapshot metadata document ids as structured arrays", () => {
    expect(
      patientSnapshotMetadataSchema.parse({ documentIds: ["doc-1", "doc-2"] }),
    ).toMatchObject({
      schemaVersion: 1,
      documentIds: ["doc-1", "doc-2"],
    });
  });
});
```

- [ ] **Step 3: Write schemaVersion at producer boundaries**

Update document upload metadata:

```ts
metadata: JSON.stringify(
  documentMetadataSchema.parse({
    schemaVersion: 1,
    originalFileName: file.name,
    sanitizedFileName: sanitizedName,
    warnings: warnings.length ? warnings : undefined,
    ...resolvedSourceMetadata,
  }),
),
```

Update document worker insight metadata:

```ts
insightMetadata: JSON.stringify(insightMetadataSchema.parse(insightMetadata)),
```

Update patient context snapshot writes in `app/lib/services/patient-context.server.ts` so `schemaVersion` is `1` and `metadata.documentIds` is an array. Keep the existing comma-separated `documentIds` column until the analysis lineage plan normalizes invalidation.

- [ ] **Step 4: Run metadata tests**

Run:

```bash
pnpm exec vitest run tests/document-metadata-contracts.test.ts tests/documents.binary-ingest.test.ts tests/document-storage.server.test.ts
```

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add app/lib/documents/metadata-contracts.ts tests/document-metadata-contracts.test.ts workers/doc/index.ts workers/doc/recovery.ts app/lib/services/document-storage.server.ts app/lib/services/patient-context.server.ts
git commit -m "feat: version document metadata contracts"
```

## Final Verification

- [ ] Run:

```bash
pnpm exec vitest run tests/drizzle-meta.test.ts tests/document-insight-artifacts.test.ts tests/document-insights.server.test.ts tests/documents.binary-ingest.test.ts tests/molecular-tumor-board.worker.test.ts tests/document-metadata-contracts.test.ts tests/document-storage.server.test.ts
pnpm run typecheck
pnpm run check
```

Expected: all commands pass.
