import { and, eq, isNull, sql } from "drizzle-orm";
import {
  assessLabResult,
  classifyLabResult,
  isOutsideRangeAssessment,
  type LabResultCategory,
  type LabResultRelevanceReason,
  projectLabFlag,
  qualitativeFlag,
} from "~/lib/clinical/lab-results";
import { standardizeBiomarker } from "~/lib/clinical/unit-conversion";
import { db } from "~/lib/database/db.server";
import { biomarkerResults } from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import { acceptedLabSource } from "~/lib/services/patient-context-eligibility";
import {
  buildPatientDateDisplay,
  type PatientBiomarkerReading,
  type PatientLabResultReading,
} from "./types";

const logger = createLogger("labs");

export function parseLabResultReasons(
  value: string | null,
): LabResultRelevanceReason[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is LabResultRelevanceReason =>
        entry === "outside_range" ||
        entry === "source_flagged" ||
        entry === "oncology_relevant" ||
        entry === "cancer_care_monitoring",
    );
  } catch {
    return [];
  }
}

export function mapLabResultRow(
  row: typeof biomarkerResults.$inferSelect,
): PatientLabResultReading {
  return {
    id: row.id,
    biomarker: row.biomarker,
    resultType: row.resultType,
    value: row.value,
    stringValue: row.stringValue,
    unit: row.unit,
    referenceMin: row.referenceMin,
    referenceMax: row.referenceMax,
    isFlagged: Boolean(row.isFlagged),
    observedAt: row.observedAt,
    ...buildPatientDateDisplay({
      storedDate: row.observedAt,
      source: row.observedAtSource,
      confidence: row.observedAtConfidence,
      note: row.observedAtNote,
    }),
    documentId: row.documentId,
    category: row.category as LabResultCategory,
    relevanceReasons: parseLabResultReasons(row.relevanceReasons),
    sourcePanel: row.sourcePanel,
    clinicalNote: row.clinicalNote,
  };
}

export function isLegacyRelevantLabResult(
  row: typeof biomarkerResults.$inferSelect,
): boolean {
  const reasons = parseLabResultReasons(row.relevanceReasons);
  if (row.documentId === null || row.reviewerAuthority || reasons.length > 0)
    return true;
  if (row.category !== "other_relevant") return true;
  return classifyLabResult({
    name: row.biomarker,
    resultType: row.resultType,
    value: row.value,
    stringValue: row.stringValue,
    unit: row.unit,
    referenceMin: row.referenceMin,
    referenceMax: row.referenceMax,
  }).eligible;
}

export function isCancerBiomarkerReading(
  reading: PatientLabResultReading,
): boolean {
  if (reading.category === "cancer_biomarker") return true;
  if (reading.relevanceReasons.includes("oncology_relevant")) return true;
  return (
    classifyLabResult({
      name: reading.biomarker,
      resultType: reading.resultType,
      value: reading.value,
      stringValue: reading.stringValue,
      unit: reading.unit,
      referenceMin: reading.referenceMin,
      referenceMax: reading.referenceMax,
    }).category === "cancer_biomarker"
  );
}

export async function getPatientLabResults(
  patientId: string,
  { limit = 100 }: { limit?: number } = {},
): Promise<PatientLabResultReading[]> {
  const rows = await db.query.biomarkerResults.findMany({
    where: and(
      eq(biomarkerResults.patientId, patientId),
      acceptedLabSource(patientId),
    ),
    orderBy: (result, { asc: orderAsc, desc: orderDesc }) => [
      orderAsc(sql<number>`
        CASE
          WHEN ${result.observedAtSource} = 'upload_date'
            AND ${result.observedAtConfidence} = 'low'
          THEN 1
          ELSE 0
        END
      `),
      orderDesc(result.observedAt),
      orderDesc(result.createdAt),
    ],
    limit,
  });

  return rows
    .filter(isLegacyRelevantLabResult)
    .map((row) => mapLabResultRow(projectLabFlag(row)));
}

export async function getPatientCancerBiomarkers(
  patientId: string,
  { limit = 100 }: { limit?: number } = {},
): Promise<PatientLabResultReading[]> {
  const rows = await getPatientLabResults(patientId, { limit });
  return rows.filter(isCancerBiomarkerReading);
}

export async function getPatientAbnormalLabResults(
  patientId: string,
  { limit = 100 }: { limit?: number } = {},
): Promise<PatientLabResultReading[]> {
  const rows = await getPatientLabResults(patientId, { limit });
  return rows.filter(
    (row) => row.isFlagged || row.relevanceReasons.includes("outside_range"),
  );
}

export async function getPatientCancerCareMonitoringLabs(
  patientId: string,
  { limit = 100 }: { limit?: number } = {},
): Promise<PatientLabResultReading[]> {
  const rows = await getPatientLabResults(patientId, { limit });
  return rows.filter((row) =>
    row.relevanceReasons.includes("cancer_care_monitoring"),
  );
}

export async function getPatientBiomarkers(
  patientId: string,
  options: { limit?: number } = {},
): Promise<PatientBiomarkerReading[]> {
  return getPatientCancerBiomarkers(patientId, options);
}

export async function createBiomarkerReading(params: {
  patientId: string;
  biomarker: string;
  resultType: "numeric" | "qualitative";
  value?: number;
  stringValue?: string;
  unit?: string;
  referenceMin?: number | null;
  referenceMax?: number | null;
  observedAt: Date;
}): Promise<PatientBiomarkerReading> {
  const {
    patientId,
    biomarker,
    resultType,
    value,
    stringValue,
    unit,
    referenceMin,
    referenceMax,
    observedAt,
  } = params;

  const now = new Date();
  const observedAtKey = observedAt.toISOString().slice(0, 10);
  const entryId = crypto.randomUUID();

  let finalValue: number | null = null;
  let finalStringValue: string | null = null;
  let finalUnit = "";
  let finalReferenceMin: number | null = null;
  let finalReferenceMax: number | null = null;
  let isFlagged = false;

  if (resultType === "qualitative") {
    // Qualitative biomarkers - no standardization
    finalStringValue = stringValue ?? null;
    isFlagged = qualitativeFlag(finalStringValue);
    finalUnit = unit?.trim() ?? "";
  } else {
    const numericUnit = unit?.trim() ?? "";
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError("Numeric lab results require a finite value");
    }
    if (!numericUnit) {
      throw new TypeError("Numeric lab results require a unit");
    }
    // Numeric biomarkers - apply unit standardization
    const standardized = standardizeBiomarker(
      biomarker,
      value,
      numericUnit,
      referenceMin ?? null,
      referenceMax ?? null,
    );

    finalValue = standardized.value;
    finalUnit = standardized.unit;
    finalReferenceMin = standardized.referenceMin;
    finalReferenceMax = standardized.referenceMax;

    isFlagged = isOutsideRangeAssessment(
      assessLabResult({
        resultType,
        value: finalValue,
        referenceMin: finalReferenceMin,
        referenceMax: finalReferenceMax,
      }),
    );
  }

  const classification = classifyLabResult({
    name: biomarker,
    resultType,
    value: finalValue,
    stringValue: finalStringValue,
    unit: finalUnit,
    referenceMin: finalReferenceMin,
    referenceMax: finalReferenceMax,
  });

  await db.insert(biomarkerResults).values({
    id: entryId,
    patientId,
    biomarker: classification.name === "eGFR" ? "eGFR" : biomarker,
    resultType,
    value: finalValue,
    stringValue: finalStringValue,
    unit: finalUnit,
    referenceMin: finalReferenceMin,
    referenceMax: finalReferenceMax,
    isFlagged,
    observedAt: observedAtKey,
    category: classification.category,
    relevanceReasons: JSON.stringify(classification.relevanceReasons),
    sourcePanel: null,
    clinicalNote: null,
    createdAt: now,
    updatedAt: now,
  });

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after biomarker reading",
      {
        patientId,
        biomarkerId: entryId,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }

  return {
    id: entryId,
    biomarker: classification.name === "eGFR" ? "eGFR" : biomarker,
    resultType,
    value: finalValue,
    stringValue: finalStringValue,
    unit: finalUnit,
    referenceMin: finalReferenceMin,
    referenceMax: finalReferenceMax,
    isFlagged,
    observedAt: observedAtKey,
    ...buildPatientDateDisplay({
      storedDate: observedAtKey,
      source: "legacy_unknown",
      confidence: "unknown",
      note: null,
    }),
    documentId: null,
    category: classification.category,
    relevanceReasons: classification.relevanceReasons,
    sourcePanel: null,
    clinicalNote: null,
  };
}

export async function updateBiomarkerReading(params: {
  id: string;
  patientId: string;
  biomarker: string;
  resultType: "numeric" | "qualitative";
  value?: number;
  stringValue?: string;
  unit?: string;
  referenceMin?: number | null;
  referenceMax?: number | null;
  observedAt: Date;
}): Promise<void> {
  const {
    id,
    patientId,
    biomarker,
    resultType,
    value,
    stringValue,
    unit,
    referenceMin,
    referenceMax,
    observedAt,
  } = params;

  const now = new Date();
  const observedAtKey = observedAt.toISOString().slice(0, 10);

  let finalValue: number | null = null;
  let finalStringValue: string | null = null;
  let finalUnit = "";
  let finalReferenceMin: number | null = null;
  let finalReferenceMax: number | null = null;
  let isFlagged = false;

  if (resultType === "qualitative") {
    finalStringValue = stringValue ?? null;
    isFlagged = qualitativeFlag(finalStringValue);
    finalUnit = unit?.trim() ?? "";
  } else {
    const numericUnit = unit?.trim() ?? "";
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError("Numeric lab results require a finite value");
    }
    if (!numericUnit) {
      throw new TypeError("Numeric lab results require a unit");
    }
    const standardized = standardizeBiomarker(
      biomarker,
      value,
      numericUnit,
      referenceMin ?? null,
      referenceMax ?? null,
    );

    finalValue = standardized.value;
    finalUnit = standardized.unit;
    finalReferenceMin = standardized.referenceMin;
    finalReferenceMax = standardized.referenceMax;

    isFlagged = isOutsideRangeAssessment(
      assessLabResult({
        resultType,
        value: finalValue,
        referenceMin: finalReferenceMin,
        referenceMax: finalReferenceMax,
      }),
    );
  }

  const classification = classifyLabResult({
    name: biomarker,
    resultType,
    value: finalValue,
    stringValue: finalStringValue,
    unit: finalUnit,
    referenceMin: finalReferenceMin,
    referenceMax: finalReferenceMax,
  });

  await db
    .update(biomarkerResults)
    .set({
      biomarker: classification.name === "eGFR" ? "eGFR" : biomarker,
      resultType,
      value: finalValue,
      stringValue: finalStringValue,
      unit: finalUnit,
      referenceMin: finalReferenceMin,
      referenceMax: finalReferenceMax,
      isFlagged,
      observedAt: observedAtKey,
      category: classification.category,
      relevanceReasons: JSON.stringify(classification.relevanceReasons),
      sourcePanel: null,
      clinicalNote: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(biomarkerResults.id, id),
        eq(biomarkerResults.patientId, patientId),
        isNull(biomarkerResults.documentId),
      ),
    );

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after biomarker update",
      {
        patientId,
        biomarkerId: id,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }
}

export async function deleteBiomarkerReading(
  id: string,
  patientId: string,
): Promise<void> {
  await db
    .delete(biomarkerResults)
    .where(
      and(
        eq(biomarkerResults.id, id),
        eq(biomarkerResults.patientId, patientId),
        isNull(biomarkerResults.documentId),
      ),
    );

  try {
    await updatePatientContextSnapshot(db, patientId);
  } catch (error) {
    logger.warn(
      "Failed to refresh patient context snapshot after biomarker deletion",
      {
        patientId,
        biomarkerId: id,
        error: error instanceof Error ? error.message : String(error),
      },
    );
  }
}
