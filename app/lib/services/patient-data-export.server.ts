import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";

import {
  EXPORT_BIOMARKERS,
  EXPORT_DOCUMENT_TYPES,
  EXPORT_EVENT_TYPES,
  EXPORT_UNITS,
  exportCategory,
} from "~/lib/anonymization/research-export-fields";
import { db } from "~/lib/database/db.server";
import {
  biomarkerResults,
  dataCampaigns,
  dataExports,
  documentInsights,
  documents as documentsTable,
  patientConsents,
  rewardLedgerEntries,
  supportAuditEntries,
  timelineEvents,
} from "~/lib/database/schema";
import { DataExportError } from "~/lib/services/errors";

type ExportSection = "documents" | "biomarkers" | "timeline";

const DEIDENTIFICATION_POLICY_VERSION = "structured_allowlist_v2" as const;

export type PatientDataExportRequest = {
  patientId: string;
  campaignId: string;
  requestedBy: string;
  includeDocuments?: boolean;
  includeBiomarkers?: boolean;
  includeTimeline?: boolean;
  metadata?: Record<string, unknown>;
  releaseApproved?: boolean;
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
  referenceMin: number | null;
  referenceMax: number | null;
  isFlagged: boolean | null;
  observedAt: string | null;
  category: string | null;
  relevanceReasons: string[];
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
  labResults?: BiomarkerExportEntry[];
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
  if (request.releaseApproved !== true) {
    throw new DataExportError("deidentification_validation_required", 503);
  }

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
    throw new DataExportError("export_section_required", 400);
  }

  const consent = await database.query.patientConsents.findFirst({
    where: and(
      eq(patientConsents.patientId, patientId),
      eq(patientConsents.campaignId, campaignId),
    ),
  });

  if (!consent || !consent.consentGiven) {
    throw new DataExportError("consent_required", 409);
  }

  const campaign = await database.query.dataCampaigns.findFirst({
    where: eq(dataCampaigns.id, campaignId),
  });

  const dateShiftOffset = deriveDateShiftOffset(consent.id);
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
      documentType: exportCategory(doc.documentType, EXPORT_DOCUMENT_TYPES),
      uploadedAt: shiftTimestamp(doc.uploadedAt, dateShiftOffset),
      summary: null,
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
        referenceMin: biomarkerResults.referenceMin,
        referenceMax: biomarkerResults.referenceMax,
        isFlagged: biomarkerResults.isFlagged,
        observedAt: biomarkerResults.observedAt,
        category: biomarkerResults.category,
        relevanceReasons: biomarkerResults.relevanceReasons,
      })
      .from(biomarkerResults)
      .where(eq(biomarkerResults.patientId, patientId));

    const exportedRows = biomarkerRows.map((row) => ({
      biomarker: exportCategory(
        row.biomarker,
        EXPORT_BIOMARKERS,
        "unspecified",
      )!,
      resultType: exportCategory(
        row.resultType,
        ["numeric", "qualitative"],
        "numeric",
      )!,
      value: row.value ?? null,
      stringValue: exportCategory(row.stringValue, [
        "positive",
        "negative",
        "detected",
        "not detected",
        "equivocal",
        "normal",
        "abnormal",
      ]),
      unit: exportCategory(row.unit, EXPORT_UNITS),
      referenceMin: row.referenceMin ?? null,
      referenceMax: row.referenceMax ?? null,
      isFlagged: row.isFlagged ?? null,
      observedAt: shiftFlexibleDate(row.observedAt, dateShiftOffset),
      category: exportCategory(row.category, [
        "cancer_biomarker",
        "other_relevant",
        "general_health",
      ]),
      relevanceReasons: [],
    }));
    payload.biomarkers = exportedRows;
    payload.labResults = exportedRows;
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
      eventType: exportCategory(event.eventType, EXPORT_EVENT_TYPES, "other")!,
      eventDate: shiftFlexibleDate(event.eventDate, dateShiftOffset),
      title: exportCategory(event.eventType, EXPORT_EVENT_TYPES, "other")!,
      description: null,
    }));
    activeSections.push("timeline");
  }

  const recordCount =
    (payload.documents?.length ?? 0) +
    (payload.biomarkers?.length ?? 0) +
    (payload.timeline?.length ?? 0);

  const latestConsent = await database.query.patientConsents.findFirst({
    where: eq(patientConsents.id, consent.id),
  });

  if (
    !latestConsent ||
    !latestConsent.consentGiven ||
    latestConsent.revokedAt
  ) {
    throw new DataExportError("consent_required", 409);
  }

  const durableJobId =
    typeof metadata?.jobId === "string" ? metadata.jobId : null;
  const exportId = durableJobId ? `export:${durableJobId}` : nanoid();
  const now = new Date();

  const jobId =
    metadata && typeof metadata.jobId === "string" ? metadata.jobId : null;
  const initiatedBy =
    metadata && typeof metadata.initiatedBy === "string"
      ? metadata.initiatedBy
      : null;
  const consentReceiptHash = extractConsentReceiptHash(
    latestConsent.metadata ?? null,
  );

  const rewardAmountCents = campaign?.rewardAmountCents ?? 0;
  const rewardCurrency = campaign?.rewardCurrency ?? "USD";
  // The first durable export fixes its contents and financial terms. Every later
  // write uses that identity and saved terms, including after a partial failure.
  await database
    .insert(dataExports)
    .values({
      id: exportId,
      patientId,
      campaignId,
      exportDate: now,
      dataTypes: JSON.stringify(activeSections),
      anonymizedData: JSON.stringify(payload),
      exportFormat: "json",
      exportedBy: requestedBy,
      metadata: JSON.stringify({
        ...metadata,
        jobId,
        initiatedBy,
        sections: activeSections,
        recordCount,
        consentId: consent.id,
        consentReceiptHash,
        dateShiftOffset,
        deidentificationPolicyVersion: DEIDENTIFICATION_POLICY_VERSION,
        rewardAmountCents,
        rewardCurrency,
      }),
      recordCount,
      paymentStatus: "pending",
      paymentReference: rewardAmountCents > 0 ? `reward:${exportId}` : null,
      createdAt: now,
    })
    .onConflictDoNothing();
  const persisted = await database.query.dataExports.findFirst({
    where: eq(dataExports.id, exportId),
  });
  if (
    !persisted ||
    persisted.patientId !== patientId ||
    persisted.campaignId !== campaignId
  )
    throw new DataExportError("export_identity_conflict", 409);
  const saved = JSON.parse(persisted.metadata ?? "{}") as {
    rewardAmountCents?: number;
    rewardCurrency?: string;
    consentId?: string;
  };
  await database
    .insert(supportAuditEntries)
    .values({
      id: `audit:${exportId}`,
      actorId: requestedBy,
      patientId,
      action: "exported_data",
      resourceType: "data_campaign",
      resourceId: campaignId,
      metadata: JSON.stringify({
        ...JSON.parse(persisted.metadata ?? "{}"),
        exportId,
        campaignId,
      }),
      createdAt: persisted.createdAt,
    })
    .onConflictDoNothing();
  if (persisted.paymentReference)
    await database
      .insert(rewardLedgerEntries)
      .values({
        id: persisted.paymentReference,
        patientId,
        campaignId,
        consentId: saved.consentId ?? consent.id,
        exportId,
        entryType: "export",
        status: "pending",
        amountCents: saved.rewardAmountCents ?? rewardAmountCents,
        currency: saved.rewardCurrency ?? rewardCurrency,
        notes: "Pending sponsor-funded compensation for this export.",
        createdAt: persisted.createdAt,
        updatedAt: now,
      })
      .onConflictDoNothing();

  return {
    exportId,
    recordCount: persisted?.recordCount ?? recordCount,
    sections: persisted
      ? (JSON.parse(persisted.dataTypes) as ExportSection[])
      : activeSections,
    payload: persisted?.anonymizedData
      ? (JSON.parse(persisted.anonymizedData) as PatientDataExportPayload)
      : payload,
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

function extractConsentReceiptHash(
  metadataRaw: string | null | undefined,
): string | null {
  if (!metadataRaw) return null;

  try {
    const parsed = JSON.parse(metadataRaw) as unknown;
    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    const value = (parsed as Record<string, unknown>).polarisConsentReceiptHash;
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}
