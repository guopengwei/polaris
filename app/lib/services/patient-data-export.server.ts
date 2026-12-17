import { and, eq, sql } from "drizzle-orm";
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
  dataExports,
  documents as documentsTable,
  patientConsents,
  timelineEvents,
} from "~/lib/database/schema";
import { DataExportError } from "~/lib/services/errors";
import { requireExportReceipt } from "./research-consent-contract.server";

type ExportSection = "documents" | "biomarkers" | "timeline";

export type PatientDataExportRequest = {
  patientId: string;
  campaignId: string;
  requestedBy: string;
  includeDocuments?: boolean;
  includeBiomarkers?: boolean;
  includeTimeline?: boolean;
  metadata?: Record<string, unknown>;
  releaseApproved?: boolean;
  execution?: { jobId: string; token: string };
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

  if (!consent?.consentGiven || consent.revokedAt) {
    throw new DataExportError("consent_required", 409);
  }

  const {
    receipt,
    hash: consentReceiptHash,
    revision,
  } = await requireExportReceipt(consent);

  // New admissions are pinned to the consent event observed at request time.
  // Legacy queued jobs are still subject to the existing final receipt checks.
  if (
    metadata?.consentRevision !== undefined &&
    metadata.consentRevision !== revision
  ) {
    throw new DataExportError("consent_required", 409);
  }

  const dateShiftOffset = deriveDateShiftOffset(consent.id);
  const payload: PatientDataExportPayload = {};
  const activeSections: ExportSection[] = [];

  if (includeDocuments) {
    const documents = await database
      .select({
        documentType: documentsTable.documentType,
        uploadedAt: documentsTable.uploadedAt,
      })
      .from(documentsTable)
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
      biomarker:
        exportCategory(row.biomarker, EXPORT_BIOMARKERS, "unspecified") ??
        "unspecified",
      resultType:
        exportCategory(row.resultType, ["numeric", "qualitative"], "numeric") ??
        "numeric",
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
      eventType:
        exportCategory(event.eventType, EXPORT_EVENT_TYPES, "other") ?? "other",
      eventDate: shiftFlexibleDate(event.eventDate, dateShiftOffset),
      title:
        exportCategory(event.eventType, EXPORT_EVENT_TYPES, "other") ?? "other",
      description: null,
    }));
    activeSections.push("timeline");
  }

  const recordCount =
    (payload.documents?.length ?? 0) +
    (payload.biomarkers?.length ?? 0) +
    (payload.timeline?.length ?? 0);

  const jobId =
    request.execution?.jobId ??
    (typeof metadata?.jobId === "string" ? metadata.jobId : null);
  const exportId = jobId ? `export:${jobId}` : nanoid();
  const now = new Date();

  const initiatedBy =
    metadata && typeof metadata.initiatedBy === "string"
      ? metadata.initiatedBy
      : null;
  const { amountCents: rewardAmountCents, currency: rewardCurrency } =
    receipt.compensation;
  // The first durable export fixes its contents and financial terms. Every later
  // write uses that identity and saved terms, including after a partial failure.
  const exportMetadata = JSON.stringify({
    ...metadata,
    jobId,
    initiatedBy,
    sections: activeSections,
    recordCount,
    consentId: consent.id,
    consentReceiptHash,
    dateShiftOffset,
    deidentificationPolicyVersion: receipt.deidentification.policyVersion,
    consentRevision: revision,
    termsVersion: receipt.termsVersion,
    rewardAmountCents,
    rewardCurrency,
    rewardType: receipt.compensation.rewardType,
    executionJobId: request.execution?.jobId ?? null,
    publicationVersion: 1,
  });
  const ownsJob = request.execution
    ? sql`EXISTS (SELECT 1 FROM campaign_export_jobs j WHERE j.id = ${request.execution.jobId}
        AND j.execution_token = ${request.execution.token} AND j.status = 'processing'
        AND j.campaign_id = ${campaignId} AND j.patient_id = ${patientId}
        AND j.requested_by = ${requestedBy} AND j.lease_expires_at > unixepoch())`
    : sql`1`;
  // Publication and recovery must both be bound to the current, non-revoked event.
  const isCurrent = sql`c.id = ${consent.id} AND c.patient_id = ${patientId}
      AND c.campaign_id = ${campaignId} AND c.consent_given = 1 AND c.revoked_at IS NULL
      AND c.metadata IS ${consent.metadata} AND c.updated_at = ${Math.floor(consent.updatedAt.getTime() / 1000)}
      AND EXISTS (SELECT 1 FROM consent_events e WHERE e.id=${revision} AND e.consent_id=c.id
        AND e.event_type='consent_granted' AND json_extract(e.payload,'$.receiptHash')=${consentReceiptHash}
        AND json_extract(e.payload,'$.actorId')=c.patient_id AND json_extract(e.payload,'$.campaignId')=c.campaign_id)
      AND EXISTS (SELECT 1 FROM data_campaigns campaign WHERE campaign.id=c.campaign_id AND campaign.status='active'
        AND campaign.title IS ${receipt.campaign.title} AND campaign.description IS ${receipt.campaign.description ?? null}
        AND campaign.organization_name IS ${receipt.campaign.organizationName} AND campaign.purpose IS ${receipt.campaign.purpose}
        AND campaign.requestor_type IS ${receipt.campaign.requestorType} AND campaign.usage_type IS ${receipt.campaign.usageType}
        AND coalesce(campaign.data_snapshot_version,'v1') IS ${receipt.termsVersion})
      `;
  const timestamp = Math.floor(now.getTime() / 1000);
  const published = await database.get<{ id: string }>(sql`
    INSERT INTO data_exports (id, patient_id, campaign_id, export_date, data_types, anonymized_data,
      export_format, exported_by, metadata, record_count, payment_status, payment_reference, created_at)
    SELECT ${exportId}, ${patientId}, ${campaignId}, ${timestamp}, ${JSON.stringify(activeSections)},
      ${JSON.stringify(payload)}, 'json', ${requestedBy}, ${exportMetadata}, ${recordCount}, 'pending',
      ${rewardAmountCents > 0 ? `reward:${exportId}` : null}, ${timestamp}
    FROM patient_consents c WHERE ${isCurrent} AND ${ownsJob}
    AND EXISTS (SELECT 1 FROM sqlite_master WHERE type='trigger' AND name='publish_research_export')
    ON CONFLICT (id) DO NOTHING RETURNING id`);
  // Queue retries read the terminal job; an expired writer cannot adopt a
  // publication committed by a different execution token.
  if (request.execution && !published)
    throw new DataExportError("consent_required", 409);
  const persisted = await database.query.dataExports.findFirst({
    where: and(
      eq(dataExports.id, exportId),
      eq(dataExports.exportedBy, requestedBy),
      sql`EXISTS (SELECT 1 FROM patient_consents c WHERE ${isCurrent})`,
    ),
  });
  if (!persisted) throw new DataExportError("consent_required", 409);
  if (persisted.patientId !== patientId || persisted.campaignId !== campaignId)
    throw new DataExportError("export_identity_conflict", 409);
  const saved = JSON.parse(persisted.metadata ?? "{}") as {
    rewardAmountCents?: number;
    rewardCurrency?: string;
    rewardType?: string;
    publicationVersion?: number;
    consentId?: string;
    consentReceiptHash?: string;
    consentRevision?: string;
  };
  if (
    saved.publicationVersion !== 1 ||
    saved.rewardType !== receipt.compensation.rewardType ||
    saved.consentId !== consent.id ||
    saved.consentReceiptHash !== consentReceiptHash ||
    saved.consentRevision !== revision ||
    saved.rewardAmountCents !== rewardAmountCents ||
    saved.rewardCurrency !== rewardCurrency
  )
    throw new DataExportError("consent_required", 409);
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
