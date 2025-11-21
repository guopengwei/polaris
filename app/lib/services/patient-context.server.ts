import { desc, eq } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { sha256Hex } from "~/lib/crypto/hash";
import type * as schema from "~/lib/database/schema";
import {
  biomarkerResults,
  documentInsights,
  patientContextSnapshots,
  patientSelfReports,
} from "~/lib/database/schema";

type PolarisDb = DrizzleD1Database<typeof schema>;

type ContextSnapshot = {
  summary: string;
  documentIds: string[];
  hash: string;
};

/**
 * Updates the patient context snapshot by aggregating recent documents and self-reports.
 * This snapshot is used for AI-powered guideline recommendations.
 *
 * Called when:
 * - Documents are uploaded
 * - Timeline events are created/updated
 * - Biomarkers are created/updated
 *
 * Does NOT trigger automatic guideline analysis.
 */
export async function updatePatientContextSnapshot(
  db: PolarisDb,
  patientId: string,
  options?: {
    logger?: {
      info?: (message: string, meta?: Record<string, unknown>) => void;
    };
  },
): Promise<{ hash: string; updated: boolean }> {
  const logger = options?.logger;

  const context = await buildPatientContext(db, patientId);
  if (!context) {
    logger?.info?.(
      "Skipping context snapshot update; no patient data available",
      { patientId },
    );
    return { hash: "", updated: false };
  }

  // Check if snapshot already exists with same hash
  const existing = await db
    .select({ id: patientContextSnapshots.id })
    .from(patientContextSnapshots)
    .where(eq(patientContextSnapshots.inputHash, context.hash))
    .limit(1);

  if (existing.length > 0) {
    logger?.info?.("Patient context snapshot already up to date", {
      patientId,
      hash: context.hash,
    });
    return { hash: context.hash, updated: false };
  }

  const now = new Date();
  await upsertContextSnapshot(db, patientId, context, now);

  logger?.info?.("Patient context snapshot updated", {
    patientId,
    hash: context.hash,
    documentCount: context.documentIds.length,
  });

  return { hash: context.hash, updated: true };
}

async function buildPatientContext(
  db: PolarisDb,
  patientId: string,
): Promise<ContextSnapshot | null> {
  const [insights, reports, biomarkers] = await Promise.all([
    db
      .select({
        documentId: documentInsights.documentId,
        summary: documentInsights.summary,
        updatedAt: documentInsights.updatedAt,
      })
      .from(documentInsights)
      .where(eq(documentInsights.patientId, patientId))
      .orderBy(desc(documentInsights.updatedAt))
      .limit(25),
    db
      .select({
        recordedAt: patientSelfReports.recordedAt,
        category: patientSelfReports.category,
        symptom: patientSelfReports.symptom,
        severity: patientSelfReports.severity,
        notes: patientSelfReports.notes,
      })
      .from(patientSelfReports)
      .where(eq(patientSelfReports.patientId, patientId))
      .orderBy(desc(patientSelfReports.recordedAt))
      .limit(25),
    db.query.biomarkerResults.findMany({
      where: eq(biomarkerResults.patientId, patientId),
      orderBy: (result, { desc: orderDesc }) => [
        orderDesc(result.observedAt),
        orderDesc(result.createdAt),
      ],
      limit: 12,
    }),
  ]);

  const summaryParts: string[] = [];
  const documentIds: string[] = [];

  insights.forEach((insight: (typeof insights)[number], index: number) => {
    if (!insight.summary) return;
    summaryParts.push(
      `Document ${index + 1}: ${insight.summary.replace(/\s+/g, " ").trim()}`,
    );
    documentIds.push(insight.documentId);
  });

  if (reports.length > 0) {
    summaryParts.push("\nRecent self-reports:");
    reports.forEach((report: (typeof reports)[number]) => {
      const time =
        typeof report.recordedAt === "string"
          ? report.recordedAt
          : report.recordedAt
            ? new Date(report.recordedAt).toISOString()
            : "unknown date";
      const body = [
        report.category ?? "symptom",
        report.symptom ?? "",
        report.severity ? `severity ${report.severity}` : "",
        report.notes ?? "",
      ]
        .filter(Boolean)
        .join(" - ");
      summaryParts.push(`- ${time}: ${body}`);
    });
  }

  if (biomarkers.length > 0) {
    summaryParts.push("\nRecent biomarkers and molecular findings:");
    biomarkers.forEach((biomarker) => {
      const value = describeBiomarkerValue(biomarker);
      const flag = biomarker.isFlagged ? " (flagged)" : "";
      summaryParts.push(
        `- ${biomarker.biomarker}: ${value}${flag} recorded ${formatObservedDate(biomarker.observedAt)}`,
      );
    });
  }

  if (summaryParts.length === 0) {
    return null;
  }

  const summary = summaryParts.join("\n").slice(0, 18_000);
  const hash = await sha256Hex(summary);
  return { summary, documentIds, hash };
}

async function upsertContextSnapshot(
  db: PolarisDb,
  patientId: string,
  context: ContextSnapshot,
  timestamp: Date,
): Promise<void> {
  await db
    .insert(patientContextSnapshots)
    .values({
      id: crypto.randomUUID(),
      patientId,
      snapshotLevel: "patient",
      summary: context.summary,
      documentIds: JSON.stringify(context.documentIds),
      documentCount: context.documentIds.length,
      inputHash: context.hash,
      metadata: null,
      tokenCount: null,
      generatedAt: timestamp,
      lastAccessedAt: timestamp,
      createdAt: timestamp,
    })
    .onConflictDoUpdate({
      target: [
        patientContextSnapshots.patientId,
        patientContextSnapshots.snapshotLevel,
        patientContextSnapshots.inputHash,
      ],
      set: {
        summary: context.summary,
        documentIds: JSON.stringify(context.documentIds),
        documentCount: context.documentIds.length,
        lastAccessedAt: timestamp,
        generatedAt: timestamp,
      },
    });
}

function describeBiomarkerValue(
  row: typeof biomarkerResults.$inferSelect,
): string {
  if (row.resultType === "qualitative") {
    return row.stringValue?.trim() || "Not reported";
  }
  if (typeof row.value === "number" && Number.isFinite(row.value)) {
    const unit = row.unit?.trim() ? ` ${row.unit.trim()}` : "";
    return `${row.value}${unit}`;
  }
  if (row.stringValue?.trim()) {
    return row.stringValue.trim();
  }
  return "Not reported";
}

function formatObservedDate(value: string | null): string {
  if (!value) {
    return "an unknown date";
  }
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    return value;
  }
  return new Date(parsed).toISOString().slice(0, 10);
}
