import { and, eq } from "drizzle-orm";
import { nanoid } from "nanoid";

import { PhiAnonymizer } from "~/lib/anonymization/phi-anonymization";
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

const DEIDENTIFICATION_POLICY_VERSION = "phi_anonymization_v1" as const;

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
      biomarker: row.biomarker,
      resultType: row.resultType ?? "numeric",
      value: row.value ?? null,
      stringValue: row.stringValue
        ? anonymizer.anonymize(row.stringValue)
        : null,
      unit: row.unit ?? null,
      referenceMin: row.referenceMin ?? null,
      referenceMax: row.referenceMax ?? null,
      isFlagged: row.isFlagged ?? null,
      observedAt: shiftFlexibleDate(row.observedAt, dateShiftOffset),
      category: row.category ?? null,
      relevanceReasons: parseExportedRelevanceReasons(row.relevanceReasons),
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

  const exportId = nanoid();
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
  const shouldCreateRewardLedgerEntry = rewardAmountCents > 0;
  const rewardLedgerEntryId = shouldCreateRewardLedgerEntry ? nanoid() : null;

  if (shouldCreateRewardLedgerEntry && rewardLedgerEntryId) {
    const persistenceStatements = [
      database.insert(dataExports).values({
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
          jobId,
          initiatedBy,
          sections: activeSections,
          recordCount,
          consentId: consent.id,
          consentReceiptHash,
          dateShiftOffset,
          deidentificationPolicyVersion: DEIDENTIFICATION_POLICY_VERSION,
        }),
        validationReportKey: null,
        recordCount,
        paymentStatus: "pending",
        paymentReference: rewardLedgerEntryId,
        createdAt: now,
      }),
      database.insert(supportAuditEntries).values({
        id: crypto.randomUUID(),
        actorId: requestedBy,
        patientId,
        action: "exported_data",
        resourceType: "data_campaign",
        resourceId: campaignId,
        metadata: JSON.stringify({
          exportId,
          campaignId,
          jobId,
          initiatedBy,
          sections: activeSections,
          recordCount,
          consentId: consent.id,
          consentReceiptHash,
          deidentificationPolicyVersion: DEIDENTIFICATION_POLICY_VERSION,
        }),
        createdAt: now,
      }),
      database
        .insert(rewardLedgerEntries)
        .values({
          id: rewardLedgerEntryId,
          patientId,
          campaignId,
          consentId: consent.id,
          exportId,
          entryType: "export",
          status: "pending",
          amountCents: rewardAmountCents,
          currency: rewardCurrency,
          reference: null,
          notes: "Pending sponsor-funded compensation for this export.",
          createdAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing(),
    ] as const;
    for (const statement of persistenceStatements) await statement;
  } else {
    const persistenceStatements = [
      database.insert(dataExports).values({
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
          jobId,
          initiatedBy,
          sections: activeSections,
          recordCount,
          consentId: consent.id,
          consentReceiptHash,
          dateShiftOffset,
          deidentificationPolicyVersion: DEIDENTIFICATION_POLICY_VERSION,
        }),
        validationReportKey: null,
        recordCount,
        paymentStatus: "pending",
        paymentReference: rewardLedgerEntryId,
        createdAt: now,
      }),
      database.insert(supportAuditEntries).values({
        id: crypto.randomUUID(),
        actorId: requestedBy,
        patientId,
        action: "exported_data",
        resourceType: "data_campaign",
        resourceId: campaignId,
        metadata: JSON.stringify({
          exportId,
          campaignId,
          jobId,
          initiatedBy,
          sections: activeSections,
          recordCount,
          consentId: consent.id,
          consentReceiptHash,
          deidentificationPolicyVersion: DEIDENTIFICATION_POLICY_VERSION,
        }),
        createdAt: now,
      }),
    ] as const;
    for (const statement of persistenceStatements) await statement;
  }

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

function parseExportedRelevanceReasons(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? parsed.map((entry) => String(entry)) : [];
  } catch {
    return [];
  }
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
