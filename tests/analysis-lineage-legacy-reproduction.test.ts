import { randomUUID } from "node:crypto";
import { recordExecutionAnalysisLineage } from "@workers/shared/analysis-lineage";
import { eq } from "drizzle-orm";
import { expect, it } from "vitest";
import {
  analysisLineage,
  documentInsights,
  documents,
  patientContextSnapshots,
  user,
} from "~/lib/database/schema";
import { serializePatientSnapshotMetadata } from "~/lib/documents/metadata-contracts";
import {
  seedLineageDocumentWithInsights,
  seedLineageSnapshot,
} from "./utils/analysis-lineage-fixtures";
import { createTestContext } from "./utils/test-env";

it("retains only pinned historical lineage after a document receives a corrected insight", async () => {
  const context = await createTestContext({ seed: false });
  const { db } = context;
  const patientId = randomUUID();
  const documentId = randomUUID();
  const original = randomUUID();
  const correction = randomUUID();
  const snapshotTime = new Date("2026-01-01T00:00:05Z");
  try {
    await db.insert(user).values({
      id: patientId,
      name: "Fixture",
      email: "fixture@example.com",
      emailVerified: true,
      role: "patient",
      createdAt: snapshotTime,
      updatedAt: snapshotTime,
    });
    await seedLineageDocumentWithInsights(db, {
      patientId,
      documentId,
      olderInsightJobId: original,
      latestInsightJobId: correction,
      at: new Date("2026-01-01T00:00:10Z"),
    });
    const uploadedAt = new Date("2026-01-01T00:00:00Z");
    await db
      .update(documents)
      .set({ uploadedAt, createdAt: uploadedAt, updatedAt: uploadedAt })
      .where(eq(documents.id, documentId));
    const [laterInsight] = await db
      .delete(documentInsights)
      .where(eq(documentInsights.jobId, correction))
      .returning();
    if (!laterInsight) throw new Error("Missing synthetic correction");
    const documentIds = [documentId];
    const variants = [
      { hash: "legacy-csv", metadata: null, expected: undefined },
      {
        hash: "missing-manifest",
        metadata: serializePatientSnapshotMetadata({ documentIds }),
        expected: undefined,
      },
      {
        hash: "explicit-empty",
        metadata: serializePatientSnapshotMetadata({
          documentIds,
          sourceInsights: [],
        }),
        expected: undefined,
      },
      {
        hash: "pinned",
        metadata: serializePatientSnapshotMetadata({
          documentIds,
          sourceInsights: [
            { documentId, documentInsightId: original, sourceJobId: original },
          ],
        }),
        expected: original,
      },
    ];
    for (const { hash, metadata } of variants) {
      await seedLineageSnapshot(db, {
        patientId,
        snapshotId: hash,
        contextHash: hash,
        documentIds,
        summary: "Synthetic source",
        at: snapshotTime,
      });
      await db
        .update(patientContextSnapshots)
        .set({ metadata, ...(!metadata && { documentIds: `${documentId},` }) })
        .where(eq(patientContextSnapshots.id, hash));
    }
    await db.insert(documentInsights).values(laterInsight);
    for (const { hash, expected } of variants) {
      const outcome = await recordExecutionAnalysisLineage({
        db,
        patientId,
        contextHash: hash,
        analysisType: "deep_search_report",
        analysisRunId: hash,
      });
      expect(outcome.status).toBe(
        hash === "pinned" || hash === "explicit-empty" ? "exact" : "unknown",
      );
      expect(
        await db
          .select({ source: analysisLineage.sourceJobId })
          .from(analysisLineage)
          .where(eq(analysisLineage.analysisRunId, hash)),
        hash,
      ).toEqual(expected ? [{ source: expected }] : []);
    }
  } finally {
    context.dispose();
  }
});
