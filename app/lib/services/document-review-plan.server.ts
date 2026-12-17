import type { UnresolvedLabRow } from "~/lib/documents/review-candidates";
import {
  type DocumentReviewFacts,
  toConfirmedStructuredFacts,
} from "~/lib/documents/review-facts";
import type {
  StructuredLabResult,
  StructuredTimelineEvent,
} from "~/lib/documents/structured-extraction";

type ReviewSource = {
  sourceJobId: string | null;
  documentDate: string | null;
  staged: boolean;
  missingCandidates?: boolean;
  unresolvedLabs: UnresolvedLabRow[];
  labResults: Array<StructuredLabResult & { reviewId: string }>;
  timelineEvents: Array<StructuredTimelineEvent & { reviewId: string }>;
};

function reject(reason: string): never {
  throw new Response(reason, { status: 422 });
}

// Bind the server's trusted metadata to the command, never to a client field.
// Holding the plan in the command also makes an interrupted write replayable
// after the source rows of an edited result have been replaced.
export function buildReviewPlan(
  facts: DocumentReviewFacts,
  record: ReviewSource,
) {
  if (
    facts.sourceJobId !== undefined &&
    facts.sourceJobId !== record.sourceJobId
  )
    throw new Response("stale_evidence", { status: 409 });
  if (record.staged && !facts.sourceJobId) reject("candidate_review_required");
  if (record.missingCandidates) reject("reextraction_required");
  const structured = toConfirmedStructuredFacts(facts);
  if (structured.documentDate === record.documentDate) {
    structured.documentDate = null;
    structured.documentDateSource = null;
    structured.documentDateConfidence = null;
  }

  const labs = new Map(record.labResults.map((row) => [row.reviewId, row]));
  const events = new Map(
    record.timelineEvents.map((row) => [row.reviewId, row]),
  );
  const unresolved = new Set(record.unresolvedLabs.map((row) => row.id));
  for (const id of facts.excludedLabOccurrences ?? [])
    if (!unresolved.delete(id)) reject("invalid_occurrence");
  for (const id of facts.removedLabIds ?? [])
    if (!labs.delete(id)) reject("invalid_review_row");
  for (const id of facts.removedEventIds ?? [])
    if (!events.delete(id)) reject("invalid_review_row");

  const changes: StructuredLabResult[] = [];
  const seen = new Set<string>();
  for (const row of facts.labResults ?? []) {
    const id = row.reviewId;
    if (id && seen.has(id)) reject("duplicate_review_row");
    if (id) seen.add(id);
    const original = id ? labs.get(id) : undefined;
    if (id?.startsWith("correction:")) {
      if (
        record.unresolvedLabs.some(
          (source) =>
            source.id === id.slice("correction:".length) &&
            source.disposition === "missing_date",
        ) &&
        (!row.observedAt || !row.dateConfirmed)
      )
        reject("lab_date_confirmation_required");
      if (!unresolved.delete(id.slice("correction:".length)))
        reject("invalid_occurrence");
    } else if (id && !id.startsWith("new:") && !original)
      reject("invalid_review_row");
    if (
      row.type === "numeric" &&
      row.referenceMin !== undefined &&
      row.referenceMax !== undefined &&
      row.referenceMin > row.referenceMax
    )
      reject("invalid_reference_range");
    if (row.observedAt !== (original?.observedAt ?? "") && !row.dateConfirmed)
      reject("lab_date_confirmation_required");
    const sameReading =
      original &&
      original.name === row.name &&
      original.value === row.value &&
      (row.type === "numeric"
        ? original.type === "numeric" &&
          original.unit === row.unit &&
          original.referenceMin === row.referenceMin &&
          original.referenceMax === row.referenceMax
        : original.type === "qualitative" &&
          (row.unit ?? original.unit) === original.unit);
    if (sameReading && !row.dateConfirmed) continue;
    if (id) labs.delete(id);
    const replacement = {
      ...row,
      observedAtSource: row.dateConfirmed
        ? "manual"
        : (original?.observedAtSource ?? "legacy_unknown"),
      observedAtConfidence: row.dateConfirmed
        ? row.observedAt
          ? "high"
          : "unknown"
        : (original?.observedAtConfidence ?? "unknown"),
      observedAtNote: row.dateConfirmed ? null : original?.observedAtNote,
      sourcePanel: original?.sourcePanel,
      clinicalNote: sameReading ? original?.clinicalNote : undefined,
      abnormalFlag: sameReading ? original?.abnormalFlag : undefined,
      relevanceReasons: sameReading ? original?.relevanceReasons : undefined,
    } satisfies StructuredLabResult;
    if (replacement.type === "qualitative" && original?.type === "qualitative")
      replacement.unit ??= original.unit;
    changes.push(replacement);
  }
  if (unresolved.size) reject("lab_disposition_required");
  const timeline: StructuredTimelineEvent[] = [];
  for (const row of facts.timelineEvents ?? []) {
    const id = row.reviewId;
    if (id && seen.has(id)) reject("duplicate_review_row");
    if (id) seen.add(id);
    const original = id ? events.get(id) : undefined;
    if (id && !id.startsWith("new:") && !original) reject("invalid_review_row");
    if (id?.startsWith("undated:") && (!row.eventDate || !row.dateConfirmed))
      reject("event_date_confirmation_required");
    if (row.eventDate !== (original?.eventDate ?? "") && !row.dateConfirmed)
      reject("event_date_confirmation_required");
    if (
      original &&
      !row.dateConfirmed &&
      original.eventType === row.eventType &&
      original.title === row.title &&
      original.description === row.description
    )
      continue;
    if (id) events.delete(id);
    timeline.push({
      ...row,
      eventDateSource: row.dateConfirmed
        ? "manual"
        : (original?.eventDateSource ?? "legacy_unknown"),
      eventDateConfidence: row.dateConfirmed
        ? row.eventDate
          ? "high"
          : "unknown"
        : (original?.eventDateConfidence ?? "unknown"),
      eventDateNote: row.dateConfirmed ? null : original?.eventDateNote,
    });
  }
  if ([...events.keys()].some((id) => id.startsWith("undated:")))
    reject("event_disposition_required");
  // Older clients used unkeyed arrays for full replacement / explicit clear.
  if (
    !record.staged &&
    facts.removedLabIds === undefined &&
    facts.labResults?.every((row) => !row.reviewId)
  )
    labs.clear();
  if (
    !record.staged &&
    facts.removedEventIds === undefined &&
    facts.timelineEvents?.every((row) => !row.reviewId)
  )
    events.clear();
  if (record.staged) {
    changes.push(...labs.values());
    timeline.push(...events.values());
    labs.clear();
    events.clear();
  }
  structured.labResults = changes;
  structured.timelineEvents = timeline;
  return {
    sourceJobId: record.sourceJobId,
    structured,
    // Delete only deliberately replaced/removed rows and an interrupted
    // attempt's own inserts. Historical, non-offered rows are not editable.
    replaceLabIds: record.staged
      ? []
      : record.labResults
          .filter((row) => !labs.has(row.reviewId))
          .map((row) => row.reviewId),
    replaceEventIds: record.staged
      ? []
      : record.timelineEvents
          .filter((row) => !events.has(row.reviewId))
          .map((row) => row.reviewId),
    retainLabIds: [...labs.keys()],
    retainEventIds: [...events.keys()],
  };
}
export type ReviewPlan = ReturnType<typeof buildReviewPlan>;
