import { persistReportEmailDelivery } from "@workers/notifications/report-email-delivery";
import type { ReportEmailQueueMessage } from "@workers/shared/queues";
import { expect } from "vitest";
import { guidelineAnalysisRuns, user } from "~/lib/database/schema";
import { seedLineageSnapshot } from "./analysis-lineage-fixtures";
import type { createTestContext } from "./test-env";

export async function queueReportFixture(
  context: Awaited<ReturnType<typeof createTestContext>>,
  message: ReportEmailQueueMessage,
) {
  const { patientId, reportId, pdfR2Key } = message;
  const at = new Date();
  await context.db
    .insert(user)
    .values({
      id: patientId,
      role: "patient",
      name: "Patient",
      email: "fixture@example.test",
      emailVerified: true,
      createdAt: at,
      updatedAt: at,
    })
    .onConflictDoNothing();
  const snapshotId = crypto.randomUUID();
  await seedLineageSnapshot(context.db, {
    snapshotId,
    patientId,
    at,
    summary: "Synthetic",
    contextHash: snapshotId,
  });
  await context.db
    .insert(guidelineAnalysisRuns)
    .values({
      id: reportId,
      patientId,
      guidelineId: "fixture-guideline",
      snapshotId,
      contextHash: snapshotId,
      analysis: "Synthetic",
      model: "fixture",
      status: "completed",
      generatedAt: at,
      createdAt: at,
      updatedAt: at,
      pdfKey: pdfR2Key,
    })
    .onConflictDoUpdate({
      target: guidelineAnalysisRuns.id,
      set: { pdfKey: pdfR2Key, updatedAt: at },
    });
  const missing = !(await context.env.R2.head(pdfR2Key));
  if (missing) await context.env.R2.put(pdfR2Key, "Synthetic");
  expect(await persistReportEmailDelivery(context.env, message)).toBe(true);
  if (missing) await context.env.R2.delete(pdfR2Key);
}
