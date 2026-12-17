import { and, eq } from "drizzle-orm";
import { projectLabFlag } from "~/lib/clinical/lab-results";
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
    metadata.manualReviewReason === "unresolved_lab_results";
  const extraction = held
    ? parseExtractionMetadata(insight?.extractionMetadata)
    : null;
  const candidates = extraction?.reviewCandidates as
    | ReviewCandidates
    | undefined;
  const occurrences = (extraction?.labOccurrences ?? []) as LabOccurrence[];
  const unresolvedLabs = unresolvedLabRows(occurrences);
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
      timelineEvents: candidates.timelineEvents.map((row, index) => ({
        ...row,
        reviewId: `candidate:event:${index}`,
      })),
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
    stagedEntities: null,
    unresolvedLabs,
    labResults: labs
      .filter((row) => labSources.has(row.sourceJobId))
      .map((row) => projectLabFlag(row))
      .map((row): StructuredLabResult & { reviewId: string } => ({
        reviewId: row.id,
        name: row.biomarker,
        abnormalFlag: row.isFlagged ?? undefined,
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
