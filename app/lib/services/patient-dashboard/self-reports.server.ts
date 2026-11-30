import { and, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { patientSelfReports } from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import type { PatientSelfReport } from "./types";

const logger = createLogger("self-reports");

export async function createSelfReportEntry({
  patientId,
  category,
  recordedAt,
  symptom,
  severity,
  notes,
}: {
  patientId: string;
  category: string;
  recordedAt: Date;
  symptom: string | null;
  severity: string | null;
  notes: string | null;
}): Promise<PatientSelfReport> {
  const now = new Date();
  const entryId = crypto.randomUUID();
  const recordedAtIso = new Date(
    Date.UTC(
      recordedAt.getUTCFullYear(),
      recordedAt.getUTCMonth(),
      recordedAt.getUTCDate(),
    ),
  ).toISOString();

  await db.insert(patientSelfReports).values({
    id: entryId,
    patientId,
    category,
    symptom,
    severity,
    notes,
    recordedAt: recordedAtIso,
    metadata: null,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after self-report",
      {
        patientId,
        selfReportId: entryId,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }

  return {
    id: entryId,
    recordedAt: recordedAtIso,
    category,
    symptom,
    severity,
    notes,
  };
}

export async function updateSelfReportEntry(params: {
  id: string;
  patientId: string;
  category: string;
  recordedAt: Date;
  symptom: string | null;
  severity: string | null;
  notes: string | null;
}): Promise<void> {
  const { id, patientId, category, recordedAt, symptom, severity, notes } =
    params;

  const now = new Date();
  const recordedAtIso = new Date(
    Date.UTC(
      recordedAt.getUTCFullYear(),
      recordedAt.getUTCMonth(),
      recordedAt.getUTCDate(),
    ),
  ).toISOString();

  await db
    .update(patientSelfReports)
    .set({
      category,
      symptom,
      severity,
      notes,
      recordedAt: recordedAtIso,
      updatedAt: now,
    })
    .where(
      and(
        eq(patientSelfReports.id, id),
        eq(patientSelfReports.patientId, patientId),
      ),
    );

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after self-report update",
      {
        patientId,
        selfReportId: id,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }
}

export async function deleteSelfReportEntry(
  id: string,
  patientId: string,
): Promise<void> {
  await db
    .delete(patientSelfReports)
    .where(
      and(
        eq(patientSelfReports.id, id),
        eq(patientSelfReports.patientId, patientId),
      ),
    );

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after self-report deletion",
      {
        patientId,
        selfReportId: id,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }
}

export async function getPatientSelfReports(
  patientId: string,
  { limit = 30 }: { limit?: number } = {},
): Promise<PatientSelfReport[]> {
  const rows = await db.query.patientSelfReports.findMany({
    where: eq(patientSelfReports.patientId, patientId),
    orderBy: (report, { desc: orderDesc }) => [
      orderDesc(report.recordedAt),
      orderDesc(report.createdAt),
    ],
    limit,
  });

  return rows.map((row) => ({
    id: row.id,
    recordedAt: row.recordedAt,
    category: row.category,
    symptom: row.symptom,
    severity: row.severity,
    notes: row.notes,
  }));
}
