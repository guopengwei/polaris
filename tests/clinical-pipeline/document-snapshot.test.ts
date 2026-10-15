import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, it } from "vitest";
import {
  biomarkerResults,
  caseRefreshes,
  documentInsights,
  documentProcessingJobs,
  documents,
  patientConditionDecisions,
  patientProfiles,
  patientResolutionCommands,
  patientSelfReports,
  patientSnapshotHeads,
  releaseSets,
  timelineEvents,
  user,
} from "~/lib/database/schema";
import {
  ensureLatestSnapshot,
  updatePatientContextSnapshot,
} from "~/lib/services/patient-context.server";
import {
  getLatestPatientSnapshot,
  reconcileDirtyPatientSnapshots,
} from "~/lib/services/patient-snapshot-read.server";
import { createTestContext } from "../utils/test-env";

let context: Awaited<ReturnType<typeof createTestContext>>;
let storage: typeof import("~/lib/services/document-storage.server");
const now = new Date("2026-10-14T00:00:00Z");
beforeAll(async () => {
  context = await createTestContext({ seed: false });
  (
    globalThis as typeof globalThis & {
      __CLOUDFLARE_ENV__?: typeof context.env;
    }
  ).__CLOUDFLARE_ENV__ = context.env;
  storage = await import("~/lib/services/document-storage.server");
});
afterAll(() => {
  delete (
    globalThis as typeof globalThis & {
      __CLOUDFLARE_ENV__?: typeof context.env;
    }
  ).__CLOUDFLARE_ENV__;
  context.dispose();
});
async function patient() {
  const id = randomUUID();
  await context.db.insert(user).values({
    id,
    name: "Audit fixture",
    email: `${id}@example.test`,
    emailVerified: true,
    role: "patient",
    createdAt: now,
    updatedAt: now,
  });
  return id;
}
async function doc(
  patientId: string,
  summary = "A real clinical record",
  stamp = now,
) {
  const documentId = randomUUID();
  const jobId = randomUUID();
  await context.db.insert(documents).values({
    id: documentId,
    patientId,
    title: "Record",
    sourceType: "upload",
    storageKey: `documents/${documentId}.pdf`,
    checksum: documentId,
    contentType: "application/pdf",
    sizeBytes: 100,
    status: "ready",
    priority: "standard",
    version: 1,
    uploadedBy: patientId,
    uploadedAt: stamp,
    createdAt: stamp,
    updatedAt: stamp,
  });
  await revision(patientId, documentId, jobId, summary, stamp);
  return { documentId, jobId };
}
async function revision(
  patientId: string,
  documentId: string,
  jobId: string,
  summary: string,
  stamp: Date,
) {
  await context.db.insert(documentProcessingJobs).values({
    id: jobId,
    documentId,
    patientId,
    jobType: "ingest",
    status: "completed",
    priority: "standard",
    traceId: jobId,
    queuedAt: stamp,
    completedAt: stamp,
    updatedAt: stamp,
  });
  await context.db.insert(documentInsights).values({
    jobId,
    documentId,
    patientId,
    summary,
    createdAt: stamp,
    updatedAt: stamp,
  });
}
it("publishes an empty snapshot when the final clinical fact is withdrawn", async () => {
  const p = await patient();
  await context.db.insert(patientProfiles).values({
    patientId: p,
    primaryDiagnosis: "Breast cancer",
    createdAt: now,
    updatedAt: now,
  });
  const before = await ensureLatestSnapshot(context.db, p);
  await context.db
    .update(patientProfiles)
    .set({ primaryDiagnosis: null })
    .where(eq(patientProfiles.patientId, p));
  expect(await updatePatientContextSnapshot(context.db, p)).toMatchObject({
    updated: true,
  });
  expect((await getLatestPatientSnapshot(context.db, p))?.id).not.toBe(
    before?.id,
  );
  expect(
    (await getLatestPatientSnapshot(context.db, p))?.summary,
  ).not.toContain("Breast cancer");
});
it("keeps current sources despite long extraction histories", async () => {
  const p = await patient();
  const old = await doc(p, "KEY PRIOR DIAGNOSIS", new Date("2025-01-01"));
  const recent = await doc(p, "LATEST DOCUMENT");
  for (let i = 1; i < 51; i++)
    await revision(
      p,
      recent.documentId,
      randomUUID(),
      `Revision ${i}`,
      new Date(now.getTime() + 1000 * i),
    );
  const s = await ensureLatestSnapshot(context.db, p);
  expect(s?.documentCount).toBe(2);
  expect(s?.documentIds).toContain(old.documentId);
  expect(s?.summary).toContain("KEY PRIOR DIAGNOSIS");
});
it("preserves critical labs and safety constraints before bounded narratives", async () => {
  const p = await patient();
  for (let i = 0; i < 25; i++) {
    const d = await doc(
      p,
      `Record ${i}: ${"x".repeat(650)}`,
      new Date(now.getTime() + i * 1000),
    );
    await context.db
      .update(documentInsights)
      .set({ clinicalImplications: "y".repeat(350) })
      .where(eq(documentInsights.jobId, d.jobId));
  }
  await context.db.insert(biomarkerResults).values({
    id: randomUUID(),
    patientId: p,
    biomarker: "URGENT POTASSIUM",
    resultType: "numeric",
    value: 7.5,
    unit: "mmol/L",
    observedAt: "2026-10-14",
    observedAtSource: "manual",
    observedAtConfidence: "high",
    isFlagged: true,
    createdAt: now,
    updatedAt: now,
  });
  const s = await ensureLatestSnapshot(context.db, p);
  expect(s?.summary).toContain("URGENT POTASSIUM");
  expect(s?.summary).toContain("Medication Reconciliation Safety");
  expect(s?.documentCount).toBe(25);
  expect(s?.summary.length).toBeLessThanOrEqual(24000);
  expect(s?.summary).toContain("omitted");
  expect(JSON.parse(s?.metadata ?? "{}").incomplete).toBe(true);
});
it("keeps clinical tails within individual fields until the shared context budget", async () => {
  const p = await patient();
  const d = await doc(p, `${"Narrative ".repeat(100)} SUMMARY_TAIL`);
  await context.db
    .update(documentInsights)
    .set({
      clinicalImplications: `${"Implication ".repeat(35)} IMPLICATION_TAIL`,
    })
    .where(eq(documentInsights.jobId, d.jobId));
  await context.db.insert(patientSelfReports).values({
    id: randomUUID(),
    patientId: p,
    category: "symptom",
    recordedAt: "2026-10-14",
    notes: `${"Reported ".repeat(50)} SELF_REPORT_TAIL`,
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(timelineEvents).values({
    id: randomUUID(),
    patientId: p,
    eventType: "treatment",
    eventDate: "2026-10-14",
    title: "Recorded treatment",
    description: `${"Details ".repeat(50)} TIMELINE_TAIL`,
    createdAt: now,
    updatedAt: now,
  });
  const s = await ensureLatestSnapshot(context.db, p);
  for (const tail of [
    "SUMMARY_TAIL",
    "IMPLICATION_TAIL",
    "SELF_REPORT_TAIL",
    "TIMELINE_TAIL",
  ])
    expect(s?.summary).toContain(tail);
  expect(JSON.parse(s?.metadata ?? "{}").incomplete).toBe(false);
});
it("preserves independently sourced row dates on metadata edits", async () => {
  const p = await patient();
  const d = await doc(p);
  await context.db.insert(timelineEvents).values({
    id: randomUUID(),
    patientId: p,
    documentId: d.documentId,
    sourceJobId: d.jobId,
    eventType: "treatment",
    eventDate: "2020-01-01",
    eventDateSource: "entry_date",
    eventDateConfidence: "high",
    title: "Historical surgery",
    createdAt: now,
    updatedAt: now,
  });
  await context.db.insert(biomarkerResults).values({
    id: randomUUID(),
    patientId: p,
    documentId: d.documentId,
    sourceJobId: d.jobId,
    biomarker: "Potassium",
    resultType: "numeric",
    value: 7.5,
    observedAt: "2026-09-01",
    observedAtSource: "entry_date",
    observedAtConfidence: "high",
    createdAt: now,
    updatedAt: now,
  });
  await storage.updatePatientDocumentMetadata({
    patientId: p,
    documentId: d.documentId,
    actorId: p,
    documentDate: "2026-10-14",
  });
  expect(
    (
      await context.db.query.timelineEvents.findFirst({
        where: eq(timelineEvents.documentId, d.documentId),
      })
    )?.eventDate,
  ).toBe("2020-01-01");
  expect(
    (
      await context.db.query.biomarkerResults.findFirst({
        where: eq(biomarkerResults.documentId, d.documentId),
      })
    )?.observedAt,
  ).toBe("2026-09-01");
});
it("excludes retained sources without deleting historical snapshots", async () => {
  const p = await patient();
  const d = await doc(p);
  const s = await ensureLatestSnapshot(context.db, p);
  const releaseId = randomUUID();
  await context.db.insert(releaseSets).values({
    id: releaseId,
    gitSha: "audit",
    lockfileDigest: "audit",
    migrationHighWaterMark: "0089",
    manifestDigest: releaseId,
    status: "prepared",
    createdAt: now,
    updatedAt: now,
  });
  const refreshId = randomUUID();
  await context.db.insert(caseRefreshes).values({
    id: refreshId,
    patientId: p,
    trigger: "operator",
    actorKind: "system",
    billingOwnerId: p,
    snapshotId: s!.id,
    releaseSetId: releaseId,
    policyVersion: "audit",
    status: "completed",
    idempotencyKey: refreshId,
    createdAt: now,
    updatedAt: now,
  });
  let deletionError: unknown;
  try {
    await storage.deletePatientDocument({
      patientId: p,
      documentId: d.documentId,
      env: context.env,
    });
  } catch (error) {
    deletionError = error;
  }
  expect(deletionError).toBeUndefined();
  expect(
    await context.db.query.documents.findFirst({
      where: eq(documents.id, d.documentId),
    }),
  ).toMatchObject({ status: "archived" });
  expect(
    (await ensureLatestSnapshot(context.db, p))?.documentIds,
  ).not.toContain(d.documentId);
});
it("shares one clinical head between localized snapshot views", async () => {
  const p = await patient();
  await doc(p);
  const en = await ensureLatestSnapshot(context.db, p, { language: "en" });
  const zh = await ensureLatestSnapshot(context.db, p, { language: "zh" });
  expect(zh?.id).toBe(en?.id);
  expect(zh?.summary).not.toBe(en?.summary);
  expect((await getLatestPatientSnapshot(context.db, p))?.id).toBe(zh?.id);
  expect(
    (await ensureLatestSnapshot(context.db, p, { language: "en" }))?.id,
  ).toBe(en?.id);
});
it.each(["new-job", "reclaimed-attempt"])(
  "fences a superseded writer from deleting newer clinical facts: %s",
  async (takeover) => {
    const { persistStructuredData } = await import(
      "~/lib/services/document-structured-data.server"
    );
    const p = await patient();
    const d = await doc(p);
    const newerId = takeover === "new-job" ? randomUUID() : d.jobId;
    let injected = false;
    const structured = (
      label: string,
    ): import("~/lib/documents/structured-extraction").StructuredExtractionResult => ({
      clinicalImplications: null,
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
      documentDateNote: null,
      entities: { diagnoses: [], treatments: [], medications: [] },
      labResults: [],
      biomarkers: [],
      timelineEvents: [
        {
          eventType: "treatment",
          eventDate: "2026-10-10",
          eventDateSource: "entry_date",
          eventDateConfidence: "high",
          eventDateNote: null,
          title: label,
          description: label,
        },
      ],
      dateReview: {
        omittedLabResultsMissingDate: 0,
        omittedTimelineEventsMissingDate: 0,
      },
    });
    const wrapped = new Proxy(context.db, {
      get(target, prop, receiver) {
        if (prop !== "query") return Reflect.get(target, prop, receiver);
        return {
          ...target.query,
          timelineEvents: {
            ...target.query.timelineEvents,
            findMany: async (
              params: Parameters<
                typeof target.query.timelineEvents.findMany
              >[0],
            ) => {
              const previous =
                await target.query.timelineEvents.findMany(params);
              if (!injected) {
                injected = true;
                if (takeover === "new-job")
                  await revision(
                    p,
                    d.documentId,
                    newerId,
                    "newest",
                    new Date(now.getTime() + 1000),
                  );
                else
                  await context.db
                    .update(documentProcessingJobs)
                    .set({ attempts: 2 })
                    .where(eq(documentProcessingJobs.id, d.jobId));
                await persistStructuredData({
                  db: context.db,
                  patientId: p,
                  documentId: d.documentId,
                  jobId: newerId,
                  structured: structured("NEWEST CORRECT FACT"),
                });
              }
              return previous;
            },
          },
        };
      },
    });
    await persistStructuredData({
      db: wrapped,
      patientId: p,
      documentId: d.documentId,
      jobId: d.jobId,
      structured: structured("SUPERSEDED WRONG FACT"),
    });
    const rows = await context.db.query.timelineEvents.findMany({
      where: eq(timelineEvents.documentId, d.documentId),
    });
    expect(rows.map((row) => row.title)).toEqual(["NEWEST CORRECT FACT"]);
    expect(rows[0]?.sourceJobId).toBe(newerId);
  },
);
it("excludes superseded facts unless explicitly retained by a revision", async () => {
  const p = await patient();
  const d = await doc(p);
  const newerId = randomUUID();
  await revision(
    p,
    d.documentId,
    newerId,
    "Latest corrected report",
    new Date(now.getTime() + 1000),
  );
  await context.db.insert(biomarkerResults).values({
    id: randomUUID(),
    patientId: p,
    documentId: d.documentId,
    sourceJobId: d.jobId,
    biomarker: "SUPERSEDED POSITIVE RESULT",
    resultType: "numeric",
    value: 1,
    observedAt: "2026-09-01",
    observedAtSource: "entry_date",
    observedAtConfidence: "high",
    createdAt: now,
    updatedAt: now,
  });
  const s = await ensureLatestSnapshot(context.db, p);
  expect(s?.summary).not.toContain("SUPERSEDED POSITIVE RESULT");
  const metadata = JSON.parse(s!.metadata!);
  expect(metadata.sourceInsights[0].sourceJobId).toBe(newerId);
});
it("includes fact sources outside the narrative budget in the source manifest", async () => {
  const p = await patient();
  const omitted = await doc(p, "Old source", new Date("2024-01-01"));
  await context.db.insert(biomarkerResults).values({
    id: randomUUID(),
    patientId: p,
    documentId: omitted.documentId,
    sourceJobId: omitted.jobId,
    biomarker: "LINEAGELESS TEST",
    resultType: "numeric",
    value: 99,
    observedAt: "2026-10-14",
    observedAtSource: "entry_date",
    observedAtConfidence: "high",
    createdAt: now,
    updatedAt: now,
  });
  for (let i = 0; i < 25; i++)
    await doc(p, `Short new source ${i}`, new Date(now.getTime() + i * 1000));
  const s = await ensureLatestSnapshot(context.db, p);
  expect(s?.summary).toContain("LINEAGELESS TEST");
  expect(s?.documentIds).toContain(omitted.documentId);
  expect(s?.metadata).toContain(omitted.jobId);
});
it("saves failed corrections as drafts and excludes contradicted evidence", async () => {
  const { updateDocumentMarkdown } = await import(
    "~/lib/services/document-insights.server"
  );
  const p = await patient();
  const d = await doc(p, "Positive cancer diagnosis");
  const decisionId = randomUUID();
  await context.db.insert(patientResolutionCommands).values({
    id: decisionId,
    patientId: p,
    issueId: `condition:${p}`,
    actorId: p,
    reviewerAuthority: "patient-reported",
    decision: "{}",
    evidenceReferences: "[]",
    sourceRevision: 0,
    sourceFingerprint: d.jobId,
    idempotencyKey: decisionId,
    commandHash: decisionId,
    commandKind: "resolve",
    createdAt: now,
  });
  await context.db.insert(patientConditionDecisions).values({
    id: decisionId,
    patientId: p,
    label: "OLD CONFIRMED POSITIVE DIAGNOSIS",
    provenance: "record",
    sourceDocumentId: d.documentId,
    sourceJobId: d.jobId,
    actorId: p,
    reviewerAuthority: "patient-reported",
    createdAt: now,
  });
  expect((await ensureLatestSnapshot(context.db, p))?.summary).toContain(
    "OLD CONFIRMED POSITIVE DIAGNOSIS",
  );
  await context.db.insert(biomarkerResults).values({
    id: randomUUID(),
    patientId: p,
    documentId: d.documentId,
    sourceJobId: d.jobId,
    biomarker: "OLD POSITIVE FINDING",
    resultType: "numeric",
    value: 1,
    observedAt: "2026-09-01",
    observedAtSource: "entry_date",
    observedAtConfidence: "high",
    createdAt: now,
    updatedAt: now,
  });
  const originalKey = context.env.GEMINI_API_KEY;
  context.env.GEMINI_API_KEY = "";
  try {
    await expect(
      updateDocumentMarkdown({
        patientId: p,
        documentId: d.documentId,
        actorId: p,
        markdown:
          "Corrected source: no malignancy, prior positive finding withdrawn.",
      }),
    ).rejects.toThrow();
  } finally {
    context.env.GEMINI_API_KEY = originalKey;
  }
  const after = await context.db.query.documentInsights.findFirst({
    where: eq(documentInsights.jobId, d.jobId),
  });
  expect(after?.summary).toBe("Positive cancer diagnosis");
  expect(after?.markdownStorageKey).toBeNull();
  const draft = await context.db.query.documentProcessingJobs.findFirst({
    where: eq(documentProcessingJobs.documentId, d.documentId),
    orderBy: (job, { desc }) => [desc(job.queuedAt), sql`rowid DESC`],
  });
  expect(draft).toMatchObject({
    status: "needs_manual_review",
    lastError: "structured_extraction_failed",
  });
  expect(
    (
      await context.db.query.documents.findFirst({
        where: eq(documents.id, d.documentId),
      })
    )?.status,
  ).toBe("manual_review");
  expect(
    (await ensureLatestSnapshot(context.db, p))?.summary ?? "",
  ).not.toContain("OLD POSITIVE FINDING");
  expect(
    (await ensureLatestSnapshot(context.db, p))?.summary ?? "",
  ).not.toContain("OLD CONFIRMED POSITIVE DIAGNOSIS");
});

it("records snapshot invalidation in the same statement as a clinical mutation and recovers it", async () => {
  const p = await patient();
  await context.db.insert(patientProfiles).values({
    patientId: p,
    primaryDiagnosis: "Original diagnosis",
    createdAt: now,
    updatedAt: now,
  });
  const original = await ensureLatestSnapshot(context.db, p);
  // Simulate a terminated request immediately after its authoritative write.
  await context.db
    .update(patientProfiles)
    .set({ primaryDiagnosis: "Corrected diagnosis" })
    .where(eq(patientProfiles.patientId, p));
  expect(
    await context.db.query.patientSnapshotHeads.findFirst({
      where: eq(patientSnapshotHeads.patientId, p),
    }),
  ).toMatchObject({ dirty: true, snapshotId: original?.id });
  await reconcileDirtyPatientSnapshots(context.db);
  const current = await getLatestPatientSnapshot(context.db, p);
  expect(current?.id).not.toBe(original?.id);
  expect(current?.summary).toContain("Corrected diagnosis");
  expect(
    await context.db.query.patientSnapshotHeads.findFirst({
      where: eq(patientSnapshotHeads.patientId, p),
    }),
  ).toMatchObject({ dirty: false });
});

it("records original source revisions for explicitly retained facts in a partial confirmation", async () => {
  const { persistStructuredData } = await import(
    "~/lib/services/document-structured-data.server"
  );
  const p = await patient();
  const d = await doc(p);
  await context.db.insert(timelineEvents).values({
    id: randomUUID(),
    patientId: p,
    documentId: d.documentId,
    sourceJobId: d.jobId,
    eventType: "treatment",
    eventDate: "2020-01-01",
    eventDateSource: "entry_date",
    eventDateConfidence: "high",
    title: "Retained surgery",
    createdAt: now,
    updatedAt: now,
  });
  const newer = randomUUID();
  await revision(
    p,
    d.documentId,
    newer,
    "Confirmed diagnoses only",
    new Date(now.getTime() + 1000),
  );
  await persistStructuredData({
    db: context.db,
    documentId: d.documentId,
    patientId: p,
    jobId: newer,
    preserveTimeline: true,
    preserveLabResults: true,
    structured: {
      clinicalImplications: null,
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
      documentDateNote: null,
      entities: { diagnoses: [], treatments: [], medications: [] },
      labResults: [],
      biomarkers: [],
      timelineEvents: [],
      dateReview: {
        omittedLabResultsMissingDate: 0,
        omittedTimelineEventsMissingDate: 0,
      },
    },
  });
  const snapshot = await ensureLatestSnapshot(context.db, p);
  expect(snapshot?.summary).toContain("Retained surgery");
  expect(snapshot?.metadata).toContain(d.jobId);
  expect(snapshot?.metadata).toContain(newer);
});
