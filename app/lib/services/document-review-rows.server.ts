import { and, eq } from "drizzle-orm";
import { assessLabResult, projectLabFlag } from "~/lib/clinical/lab-results";
import { db } from "~/lib/database/db.server";
import {
  biomarkerResults,
  type documentInsights,
  timelineEvents,
} from "~/lib/database/schema";
import type { LabOccurrence } from "~/lib/documents/lab-observation";
import {
  parseExtractionMetadata,
  parseInsightMetadata,
} from "~/lib/documents/metadata-contracts";
import {
  occurrenceId,
  type ReviewCandidates,
  unresolvedLabRows,
} from "~/lib/documents/review-candidates";
import type {
  StructuredLabResult,
  StructuredTimelineEvent,
} from "~/lib/documents/structured-extraction";
import {
  normalizePatientDateConfidence,
  normalizePatientDateSource,
} from "./patient-dashboard/types";

// Resolve against the selected insight, including older rows explicitly
// retained by it. Do not put every historical extraction back into the editor.
export async function loadDocumentReviewRows(
  documentId: string,
  patientId: string,
  insight: typeof documentInsights.$inferSelect | undefined,
) {
  const metadata = parseInsightMetadata(insight?.insightMetadata);
  const held =
    metadata?.needsManualReview &&
    metadata.structuredReviewJobId !== insight?.jobId &&
    (metadata.manualReviewReason === "unresolved_lab_results" ||
      metadata.manualReviewReason === "missing_clinical_dates" ||
      metadata.manualReviewReason === "empty_structured_results");
  const extraction = held
    ? parseExtractionMetadata(insight?.extractionMetadata)
    : null;
  const candidates = extraction?.reviewCandidates as
    | ReviewCandidates
    | undefined;
  const occurrences = (extraction?.labOccurrences ?? []) as LabOccurrence[];
  const unresolvedLabs = unresolvedLabRows(occurrences);
  // An older held extraction can have counters but no staged occurrences.
  // Require re-extraction rather than silently confirming absent rows.
  const omitted = extraction?.dateValidation as
    | {
        omittedTimelineEventsMissingDate?: number;
        omittedLabResultsMissingDate?: number;
      }
    | undefined;
  const missingCandidates =
    (omitted?.omittedTimelineEventsMissingDate ?? 0) >
      (candidates?.undatedEvents?.length ?? 0) ||
    (omitted?.omittedLabResultsMissingDate ?? 0) >
      unresolvedLabs.filter((row) => row.disposition === "missing_date").length;
  if (candidates?.version === 1) {
    const sources = new Map<number, string[]>();
    for (const row of occurrences) {
      if (row.candidateIndex === undefined) continue;
      const ids = sources.get(row.candidateIndex) ?? [];
      ids.push(occurrenceId(row));
      sources.set(row.candidateIndex, ids);
    }
    return {
      staged: true,
      missingCandidates,
      stagedEntities: Object.entries(candidates.entities).flatMap(
        ([key, values]) =>
          values.map((value) => ({
            kind:
              key === "diagnoses"
                ? "diagnosis"
                : key === "treatments"
                  ? "treatment"
                  : "medication",
            value,
          })),
      ),
      unresolvedLabs,
      labResults: candidates.labResults.map((row, index) => ({
        ...row,
        reviewId: `candidate:lab:${index}`,
        sourceRows: sources.get(index) ?? [],
      })),
      timelineEvents: [
        ...candidates.timelineEvents.map((row, index) => ({
          ...row,
          reviewId: `candidate:event:${index}`,
        })),
        ...(candidates.undatedEvents ?? []),
      ],
    };
  }

  const accepted = (retained: unknown) =>
    new Set(
      [insight?.jobId, ...(Array.isArray(retained) ? retained : [])].filter(
        Boolean,
      ),
    );
  const labSources = accepted(metadata?.retainedLabSourceJobIds);
  const eventSources = accepted(metadata?.retainedTimelineSourceJobIds);
  const [labs, events] = await Promise.all([
    db
      .select()
      .from(biomarkerResults)
      .where(
        and(
          eq(biomarkerResults.documentId, documentId),
          eq(biomarkerResults.patientId, patientId),
        ),
      ),
    db
      .select()
      .from(timelineEvents)
      .where(
        and(
          eq(timelineEvents.documentId, documentId),
          eq(timelineEvents.patientId, patientId),
        ),
      ),
  ]);
  return {
    staged: false,
    missingCandidates,
    stagedEntities: null,
    unresolvedLabs,
    labResults: labs
      .filter((row) => labSources.has(row.sourceJobId))
      .map((row) => projectLabFlag(row))
      .map((row): StructuredLabResult & { reviewId: string } => ({
        reviewId: row.id,
        name: row.biomarker,
        abnormalFlag:
          row.resultType === "numeric" && row.isFlagged
            ? !["above_range", "below_range"].includes(
                assessLabResult({
                  resultType: row.resultType,
                  value: row.value,
                  referenceMin: row.referenceMin,
                  referenceMax: row.referenceMax,
                }),
              ) ||
              (row.relevanceReasons?.includes('"source_flagged"') ?? false)
            : undefined,
        sourcePanel: row.sourcePanel,
        clinicalNote: row.clinicalNote,
        observedAt: row.observedAt,
        observedAtSource: normalizePatientDateSource(row.observedAtSource),
        observedAtConfidence: normalizePatientDateConfidence(
          row.observedAtConfidence,
        ),
        observedAtNote: row.observedAtNote,
        ...(row.resultType === "numeric" && row.value !== null
          ? {
              type: "numeric",
              value: row.value,
              unit: row.unit,
              referenceMin: row.referenceMin ?? undefined,
              referenceMax: row.referenceMax ?? undefined,
            }
          : {
              type: "qualitative",
              unit: row.unit || undefined,
              value: row.stringValue ?? String(row.value ?? ""),
            }),
      })),
    timelineEvents: events
      .filter((row) => eventSources.has(row.sourceJobId))
      .map((row): StructuredTimelineEvent & { reviewId: string } => ({
        reviewId: row.id,
        eventType: row.eventType,
        eventDate: row.eventDate,
        eventDateSource: normalizePatientDateSource(row.eventDateSource),
        eventDateConfidence: normalizePatientDateConfidence(
          row.eventDateConfidence,
        ),
        eventDateNote: row.eventDateNote,
        title: row.title,
        description: row.description,
      })),
  };
}
