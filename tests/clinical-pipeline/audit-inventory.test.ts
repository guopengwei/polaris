import { afterEach, beforeEach, expect, it } from "vitest";
import {
  caseRefreshes,
  documentInsights,
  documentProcessingJobs,
  documents,
  guidelineAnalysisRuns,
  patientContextSnapshots,
  releaseSets,
  timelineEvents,
  trialSearchPdfs,
  user,
} from "~/lib/database/schema";
import {
  buildInventorySql,
  inventoryClinicalPipeline,
  resolveInventoryOptions,
} from "../../scripts/clinical-pipeline-audit-inventory.mjs";
import { createTestContext } from "../utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
const now = new Date("2026-10-14T12:00:00Z");
const before = "2026-10-15T00:00:00Z";
const secret = "PRIVATE_CLINICAL_CONTENT_MUST_NOT_LEAVE_D1";

beforeEach(async () => {
  context = await createTestContext({ seed: false });
  await context.db.insert(user).values({
    id: "patient",
    name: secret,
    email: "private@example.invalid",
    emailVerified: true,
    role: "patient",
    preferredLanguage: "en",
    createdAt: now,
    updatedAt: now,
  });
  for (const [id, metadata] of [
    ["snapshot-legacy", "{invalid-json"],
    [
      "snapshot-current",
      JSON.stringify({ evidenceManifest: [], sourceInsights: [] }),
    ],
  ] as const) {
    await context.db.insert(patientContextSnapshots).values({
      id,
      patientId: "patient",
      snapshotLevel: "patient",
      inputHash: id,
      documentCount: 0,
      summary: secret,
      metadata,
      generatedAt: now,
      lastAccessedAt: now,
      createdAt: now,
    });
  }
});
afterEach(() => context.dispose());

function adapter() {
  return {
    async query(sql: string) {
      expect(sql).toMatch(/^WITH /u);
      return (await context.env.DB.prepare(sql).all()).results;
    },
  };
}

it("inventories retained legacy cohorts without emitting clinical content and paginates every finding once", async () => {
  await context.db.insert(documents).values({
    id: "doc",
    patientId: "patient",
    storageKey: secret,
    checksum: "checksum",
    contentType: "text/plain",
    sizeBytes: 1,
    title: secret,
    status: "ready",
    documentDateSource: "manual",
    uploadedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(timelineEvents).values({
    id: "event",
    patientId: "patient",
    documentId: "doc",
    eventType: "test",
    eventDate: "2026-01-01",
    title: secret,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(documentProcessingJobs).values({
    id: "extraction",
    documentId: "doc",
    patientId: "patient",
    jobType: "document",
    status: "failed",
    lastError: secret,
    queuedAt: now,
    updatedAt: now,
  });
  await context.db.insert(documentInsights).values({
    jobId: "extraction",
    documentId: "doc",
    patientId: "patient",
    summary: secret,
    insightMetadata: JSON.stringify({
      manualOverride: true,
      manualReviewReason: "structured_extraction_failed",
    }),
    createdAt: now,
    updatedAt: now,
  });
  for (const [id, pdfKey, createdAt] of [
    ["legacy-report", "private/old.pdf", now],
    ["guideline:current-job", "private/presentation-v2.pdf", now],
    ["future-report", "private/future.pdf", new Date("2026-10-16T00:00:00Z")],
  ] as const) {
    await context.db.insert(guidelineAnalysisRuns).values({
      id,
      patientId: "patient",
      guidelineId: "guideline",
      snapshotId: "snapshot-current",
      contextHash: "hash",
      language: "ar",
      analysis: secret,
      pdfKey,
      status: "completed",
      model: "fixture",
      generatedAt: createdAt,
      createdAt,
      updatedAt: createdAt,
    });
  }
  await context.db.insert(trialSearchPdfs).values({
    id: "trial-pdf",
    patientId: "patient",
    contextHash: "hash",
    pdfKey: "private/chinese.pdf",
    matchCount: 1,
    createdAt: now,
  });
  await context.db.insert(releaseSets).values({
    id: "release",
    gitSha: "fixture",
    lockfileDigest: "fixture",
    migrationHighWaterMark: "0089",
    manifestDigest: "fixture",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(caseRefreshes).values({
    id: "legacy-plan",
    patientId: "patient",
    trigger: "user_request",
    actorKind: "user",
    billingOwnerId: "patient",
    snapshotId: "snapshot-current",
    releaseSetId: "release",
    policyVersion: "fixture",
    idempotencyKey: "fixture",
    createdAt: now,
    updatedAt: now,
  });
  const options = resolveInventoryOptions({ before, limit: "100" });
  const all = await inventoryClinicalPipeline(adapter(), options);
  expect(
    all.findings.map((finding: { findingKind: string; recordId: string }) => [
      finding.findingKind,
      finding.recordId,
    ]),
  ).toEqual([
    ["corrected_ready", "extraction"],
    ["document_dates", "doc"],
    ["pdf_presentation", "legacy-report"],
    ["pdf_presentation", "trial-pdf"],
    ["planning_command", "legacy-plan"],
    ["report_generation", "legacy-report"],
    ["snapshot_manifest", "snapshot-legacy"],
  ]);
  expect(JSON.stringify(all)).not.toContain(secret);
  expect(JSON.stringify(all)).not.toContain("private/");
  expect(JSON.stringify(all)).not.toContain("private@example.invalid");
  expect(all.nextCursor).toBeNull();
  const paged = [];
  let after = "";
  for (let page = 0; page < 10; page += 1) {
    const result = await inventoryClinicalPipeline(adapter(), {
      ...options,
      limit: 2,
      after,
    });
    paged.push(...result.findings);
    if (!result.nextCursor) break;
    after = result.nextCursor;
  }
  expect(paged).toEqual(all.findings);
  const filtered = await inventoryClinicalPipeline(adapter(), {
    ...options,
    kind: "corrected_ready",
  });
  expect(filtered.count).toBe(1);
  const quoteCursor = await inventoryClinicalPipeline(adapter(), {
    ...options,
    after: "x'; DELETE FROM documents; --",
  });
  expect(quoteCursor.count).toBe(0);
  expect(await context.db.select().from(documents)).toHaveLength(1);
});

it("does not inventory superseded overrides as accepted corrections", async () => {
  await context.db.insert(documents).values({
    id: "doc",
    patientId: "patient",
    storageKey: "source",
    checksum: "checksum",
    contentType: "text/plain",
    sizeBytes: 1,
    status: "ready",
    uploadedAt: now,
    createdAt: now,
    updatedAt: now,
  });
  for (const [id, metadata] of [
    ["old", '{"manualOverride":true}'],
    ["accepted", "{}"],
  ] as const) {
    await context.db.insert(documentProcessingJobs).values({
      id,
      documentId: "doc",
      patientId: "patient",
      jobType: "document",
      status: "completed",
      queuedAt: now,
      updatedAt: now,
    });
    await context.db.insert(documentInsights).values({
      jobId: id,
      documentId: "doc",
      patientId: "patient",
      insightMetadata: metadata,
      createdAt: now,
      updatedAt: now,
    });
  }
  const result = await inventoryClinicalPipeline(
    adapter(),
    resolveInventoryOptions({ before, kind: "corrected_ready" }),
  );
  expect(result.count).toBe(0);
});

it("rejects write flags and invalid scope, bounds queries, and strips unexpected adapter columns", async () => {
  expect(() => resolveInventoryOptions({ before, write: "true" })).toThrow(
    "read_only",
  );
  expect(() => resolveInventoryOptions({})).toThrow("before_utc_required");
  expect(() => resolveInventoryOptions({ before: "invalid" })).toThrow(
    "before_utc_required",
  );
  expect(() =>
    resolveInventoryOptions({ before, kind: "arbitrary table" }),
  ).toThrow("kind_invalid");
  const options = resolveInventoryOptions({ before, limit: "9999" });
  expect(buildInventorySql(options)).toMatch(/LIMIT 101;$/u);
  const result = await inventoryClinicalPipeline(
    {
      query: async () => [
        {
          cursor: "x",
          findingKind: "snapshot_manifest",
          recordKind: "patient_context_snapshots",
          recordId: "opaque",
          reasonCode: "snapshot_manifest_unverified",
          clinicalContent: secret,
        },
      ],
    },
    options,
  );
  expect(JSON.stringify(result)).not.toContain(secret);
});
