import { useCallback, useState } from "react";
import type { getPatientActionDetails } from "~/lib/services/patient-action-queries.server";
import type { ReviewEvent, ReviewLab } from "./structured-facts-editor";

type Evidence = Awaited<
  ReturnType<typeof getPatientActionDetails>
>["evidence"][number];

function changes<T extends { reviewId: string }>(before: T[], after: T[]) {
  const original = new Map(before.map((row) => [row.reviewId, row]));
  const delta: T[] = [];
  for (const row of after) {
    if (JSON.stringify(row) !== JSON.stringify(original.get(row.reviewId)))
      delta.push(row);
    original.delete(row.reviewId);
  }
  return { delta, removed: [...original.keys()] };
}

export function useReviewedRows(record?: Evidence) {
  const [initial] = useState(() => ({
    labs: record?.labResults ?? [],
    events: (record?.timelineEvents ?? []).filter(
      (event): event is typeof event & ReviewEvent =>
        [
          "diagnosis",
          "treatment",
          "test",
          "scan",
          "consultation",
          "surgery",
          "medication",
        ].includes(event.eventType),
    ),
    unresolved: record?.unresolvedLabs ?? [],
    sourceJobId: record?.sourceJobId ?? null,
  }));
  const [labs, onLabs] = useState<ReviewLab[]>(initial.labs);
  const [events, onEvents] = useState<ReviewEvent[]>(initial.events);
  const [excluded, onExcluded] = useState<string[]>([]);
  const restore = useCallback((facts: Record<string, unknown>) => {
    if (Array.isArray(facts.labResults))
      onLabs(facts.labResults as ReviewLab[]);
    if (Array.isArray(facts.timelineEvents))
      onEvents(facts.timelineEvents as ReviewEvent[]);
    if (Array.isArray(facts.excludedLabOccurrences))
      onExcluded(facts.excludedLabOccurrences as string[]);
  }, []);
  const serialize = (draft: boolean) => {
    const lab = changes<ReviewLab>(initial.labs, labs);
    const event = changes<ReviewEvent>(initial.events, events);
    return {
      sourceJobId: initial.sourceJobId,
      excludedLabOccurrences: excluded,
      ...(draft
        ? { labResults: labs, timelineEvents: events }
        : {
            ...(lab.delta.length || lab.removed.length
              ? { labResults: lab.delta, removedLabIds: lab.removed }
              : {}),
            ...(event.delta.length || event.removed.length
              ? { timelineEvents: event.delta, removedEventIds: event.removed }
              : {}),
          }),
    };
  };
  return {
    editor: {
      labs,
      events,
      onLabs,
      onEvents,
      excluded,
      onExcluded,
      unresolved: initial.unresolved,
    },
    serialize,
    restore,
    incomplete:
      Boolean(record?.missingCandidates) ||
      labs.some(
        (row) =>
          initial.unresolved.some(
            (source) =>
              source.id === row.reviewId.slice("correction:".length) &&
              source.disposition === "missing_date",
          ) &&
          (!row.observedAt || !row.dateConfirmed),
      ) ||
      events.some(
        (row) =>
          row.reviewId.startsWith("undated:") &&
          (!row.eventDate || !row.dateConfirmed),
      ) ||
      labs.some(
        (row) =>
          !row.dateConfirmed &&
          row.observedAt !==
            (initial.labs.find((old) => old.reviewId === row.reviewId)
              ?.observedAt ?? ""),
      ) ||
      events.some(
        (row) =>
          !row.dateConfirmed &&
          row.eventDate !==
            (initial.events.find((old) => old.reviewId === row.reviewId)
              ?.eventDate ?? ""),
      ) ||
      initial.unresolved.some(
        (row) =>
          !excluded.includes(row.id) &&
          !labs.some((lab) => lab.reviewId === `correction:${row.id}`),
      ),
  };
}
