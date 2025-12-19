import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";

import { PhiAnonymizer } from "~/lib/anonymization/phi-anonymization";
import { db } from "~/lib/database/db.server";
import {
  biomarkerResults,
  dataExports,
  documentInsights,
  documents as documentsTable,
  patientConsents,
  timelineEvents,
} from "~/lib/database/schema";
import { DataExportError } from "~/lib/services/errors";

type ExportSection = "documents" | "biomarkers" | "timeline";

export type PatientDataExportRequest = {
  patientId: string;
  campaignId: string;
  requestedBy: string;
  includeDocuments?: boolean;
  includeBiomarkers?: boolean;
  includeTimeline?: boolean;
  metadata?: Record<string, unknown>;
};

type DocumentExportEntry = {
  documentType: string | null;
  uploadedAt: string | null;
  summary: string | null;
};

type BiomarkerExportEntry = {
  biomarker: string;
  resultType: string;
  value: number | null;
  stringValue: string | null;
  unit: string | null;
  observedAt: string | null;
};

type TimelineExportEntry = {
  eventType: string;
  eventDate: string | null;
  title: string;
  description: string | null;
};

export type PatientDataExportPayload = {
  documents?: DocumentExportEntry[];
  biomarkers?: BiomarkerExportEntry[];
  timeline?: TimelineExportEntry[];
};

export type PatientDataExportResult = {
  exportId: string;
  recordCount: number;
  sections: ExportSection[];
  payload: PatientDataExportPayload;
};

export async function generatePatientDataExport(
  request: PatientDataExportRequest,
  database: typeof db = db,
): Promise<PatientDataExportResult> {
  const {
    patientId,
    campaignId,
    requestedBy,
    includeDocuments = true,
    includeBiomarkers = true,
    includeTimeline = true,
    metadata,
  } = request;

  if (!includeDocuments && !includeBiomarkers && !includeTimeline) {
    throw new DataExportError(
      "At least one export section must be selected.",
      400,
    );
  }

  const consent = await database.query.patientConsents.findFirst({
    where: and(
      eq(patientConsents.patientId, patientId),
      eq(patientConsents.campaignId, campaignId),
    ),
  });

  if (!consent || !consent.consentGiven) {
    throw new DataExportError(
      "The patient has not granted consent for this campaign.",
      409,
    );
  }

  const dateShiftOffset = deriveDateShiftOffset(consent.id);
  const anonymizer = new PhiAnonymizer({ dateShiftDays: dateShiftOffset });
  const payload: PatientDataExportPayload = {};
  const activeSections: ExportSection[] = [];

  if (includeDocuments) {
    const documents = await database
      .select({
        documentType: documentsTable.documentType,
        uploadedAt: documentsTable.uploadedAt,
        summary: documentInsights.summary,
      })
      .from(documentsTable)
      .leftJoin(
        documentInsights,
        eq(documentInsights.documentId, documentsTable.id),
      )
      .where(eq(documentsTable.patientId, patientId));

    payload.documents = documents.map((doc) => ({
      documentType: doc.documentType ?? null,
      uploadedAt: shiftTimestamp(doc.uploadedAt, dateShiftOffset),
      summary: doc.summary ? anonymizer.anonymize(doc.summary) : null,
    }));
    activeSections.push("documents");
  }

  if (includeBiomarkers) {
    const biomarkerRows = await database
      .select({
        biomarker: biomarkerResults.biomarker,
        resultType: biomarkerResults.resultType,
        value: biomarkerResults.value,
        stringValue: biomarkerResults.stringValue,
        unit: biomarkerResults.unit,
        observedAt: biomarkerResults.observedAt,
      })
      .from(biomarkerResults)
      .where(eq(biomarkerResults.patientId, patientId));

    payload.biomarkers = biomarkerRows.map((row) => ({
      biomarker: row.biomarker,
      resultType: row.resultType ?? "numeric",
      value: row.value ?? null,
      stringValue: row.stringValue
        ? anonymizer.anonymize(row.stringValue)
        : null,
      unit: row.unit ?? null,
      observedAt: shiftFlexibleDate(row.observedAt, dateShiftOffset),
    }));
    activeSections.push("biomarkers");
  }

  if (includeTimeline) {
    const timelineRows = await database
      .select({
        eventType: timelineEvents.eventType,
        eventDate: timelineEvents.eventDate,
        title: timelineEvents.title,
        description: timelineEvents.description,
      })
      .from(timelineEvents)
      .where(eq(timelineEvents.patientId, patientId));

    payload.timeline = timelineRows.map((event) => ({
      eventType: event.eventType,
      eventDate: shiftFlexibleDate(event.eventDate, dateShiftOffset),
      title: event.title,
      description: event.description
        ? anonymizer.anonymize(event.description)
        : null,
    }));
    activeSections.push("timeline");
  }

  const recordCount =
    (payload.documents?.length ?? 0) +
    (payload.biomarkers?.length ?? 0) +
    (payload.timeline?.length ?? 0);

  const exportId = nanoid();
  const now = new Date();

  await database.insert(dataExports).values({
    id: exportId,
    patientId,
    campaignId,
    exportDate: now,
    dataTypes: JSON.stringify(activeSections),
    anonymizedData: JSON.stringify(payload),
    exportFormat: "json",
    storageKey: null,
    downloadUrl: null,
    urlExpiresAt: null,
    exportedBy: requestedBy,
    downloadedAt: null,
    metadata: JSON.stringify({
      ...metadata,
      sections: activeSections,
      recordCount,
      consentId: consent.id,
      dateShiftOffset,
    }),
    validationReportKey: null,
    recordCount,
    paymentStatus: "pending",
    paymentReference: null,
    createdAt: now,
  });

  return {
    exportId,
    recordCount,
    sections: activeSections,
    payload,
  };
}

function shiftTimestamp(
  value: Date | number | null,
  offsetDays: number,
): string | null {
  if (!value) return null;
  const date =
    value instanceof Date ? new Date(value) : new Date(Number(value));
  date.setUTCDate(date.getUTCDate() + offsetDays);
  return date.toISOString();
}

function shiftFlexibleDate(
  value: string | null | Date,
  offsetDays: number,
): string | null {
  if (!value) return null;
  const baseDate = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(baseDate.getTime())) {
    return null;
  }
  const output = new Date(baseDate);
  output.setUTCDate(output.getUTCDate() + offsetDays);
  return output.toISOString();
}

function deriveDateShiftOffset(consentId: string): number {
  let hash = 0;
  for (let index = 0; index < consentId.length; index++) {
    hash = (hash * 31 + consentId.charCodeAt(index)) | 0;
  }
  const bounded = Math.abs(hash % 20);
  return bounded + 1; // 1-20 day shift for determinism
}
