import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import type {
  AttentionReason,
  AttentionSeverity,
} from "~/lib/constants/attention";
import {
  getAttentionConfig,
  isAttentionReason,
} from "~/lib/constants/attention";
import { db } from "~/lib/database/db.server";
import {
  documents,
  messageThreads,
  patientAttentionEvents,
  patientProfiles,
  todo,
} from "~/lib/database/schema";
import { fallbackDictionary } from "~/lib/i18n/fallback-dictionary";
import { getCaregiverPatients } from "~/lib/services/caregiver-access.server";
import type {
  AttentionSummaryEntry,
  PatientQueueItem,
} from "~/lib/types/support";
import { readableReportPatients } from "./patient-workspace-access.server";
import { getQueuePatientActionCounts } from "./support-queue-action-counts.server";

type QueueEvent = {
  id: string;
  patientId: string;
  reason: AttentionReason;
  severity: AttentionSeverity;
  detectedAt: Date;
  metadata?: Record<string, unknown>;
};

const SEVERITY_SCORE: Record<AttentionSeverity, number> = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4,
};

export type SupportQueueQuickFilterValue =
  | "all"
  | "unread"
  | "high"
  | "pending-invite";

export type QueueSortOption = "attention" | "severity" | "unread" | "name";

export type SupportQueueMetrics = {
  total: number;
  highPriority: number;
  unreadMessages: number;
  pendingInvites: number;
};

export type SupportQueueFilterOption = {
  value: SupportQueueQuickFilterValue;
  label: string;
  description: string;
};

type QuickFilterDefinition = SupportQueueFilterOption & {
  predicate: (events: QueueEvent[]) => boolean;
};

const QUICK_FILTERS: QuickFilterDefinition[] = [
  {
    value: "all",
    label: fallbackDictionary.supportWorkspace.queue.filters.labels.all,
    description:
      fallbackDictionary.supportWorkspace.queue.filters.descriptions.all,
    predicate: (events) => events.length > 0,
  },
  {
    value: "unread",
    label: fallbackDictionary.supportWorkspace.queue.filters.labels.unread,
    description:
      fallbackDictionary.supportWorkspace.queue.filters.descriptions.unread,
    predicate: (events) =>
      events.some((event) => event.reason === "unread_message"),
  },
  {
    value: "high",
    label: fallbackDictionary.supportWorkspace.queue.filters.labels.high,
    description:
      fallbackDictionary.supportWorkspace.queue.filters.descriptions.high,
    predicate: (events) =>
      events.some(
        (event) => event.severity === "high" || event.severity === "critical",
      ),
  },
  {
    value: "pending-invite",
    label:
      fallbackDictionary.supportWorkspace.queue.filters.labels[
        "pending-invite"
      ],
    description:
      fallbackDictionary.supportWorkspace.queue.filters.descriptions[
        "pending-invite"
      ],
    predicate: (events) =>
      events.some((event) => event.reason === "pending_invite"),
  },
];

type GetSupportQueueArgs = {
  caregiverId: string;
  filter?: SupportQueueQuickFilterValue | null;
  search?: string | null;
  sort?: QueueSortOption | null;
  page?: number;
  pageSize?: number;
};

type QueueResult = {
  items: PatientQueueItem[];
  total: number;
  page: number;
  pageSize: number;
  filters: SupportQueueFilterOption[];
  activeFilter: SupportQueueQuickFilterValue;
  sort: QueueSortOption;
  metrics: SupportQueueMetrics;
};

export async function getSupportQueue({
  caregiverId,
  filter = "all",
  search,
  sort = "attention",
  page = 1,
  pageSize = 25,
}: GetSupportQueueArgs): Promise<QueueResult> {
  const relationships = await getCaregiverPatients(caregiverId);
  const accepted = relationships.filter(
    (relationship) => relationship.status === "accepted",
  );

  const readable = await readableReportPatients(
    caregiverId,
    accepted.map((relationship) => relationship.patient.id),
  );
  const acceptedRelationships = accepted.filter((relationship) =>
    readable.has(relationship.patient.id),
  );
  const allPatientIds = [...readable];
  const [patientActions, attentionEvents] = await Promise.all([
    getQueuePatientActionCounts(allPatientIds),
    fetchAttentionEvents(allPatientIds),
  ]);
  for (const [patientId, actions] of patientActions) {
    if (actions.counts.total > 0)
      attentionEvents.push({
        id: `patient-actions:${patientId}`,
        patientId,
        reason: "manual_review",
        severity: "medium",
        detectedAt: actions.detectedAt,
        metadata: { count: actions.counts.total },
      });
  }
  const attentionByPatient = groupAttentionByPatient(attentionEvents);

  const normalizedSearch = search?.toLowerCase().trim();
  const searchFiltered = normalizedSearch
    ? acceptedRelationships.filter(({ patient }) => {
        const haystack =
          `${patient.name ?? ""} ${patient.email ?? ""}`.toLowerCase();
        return haystack.includes(normalizedSearch);
      })
    : acceptedRelationships;

  const filterConfig = resolveFilter(filter ?? "all");

  const attentionFiltered = searchFiltered.filter((relationship) =>
    filterConfig.predicate(
      attentionByPatient.get(relationship.patient.id) ?? [],
    ),
  );

  const filteredPatientIds = attentionFiltered.map(
    (relationship) => relationship.patient.id,
  );

  const [unreadCounts, profileMap, todoCounts, documentCounts] =
    await Promise.all([
      fetchUnreadCounts({
        caregiverId,
        patientIds: filteredPatientIds,
      }),
      fetchPatientProfiles(filteredPatientIds),
      fetchTodoCounts(filteredPatientIds),
      fetchDocumentCounts(filteredPatientIds),
    ]);

  const filteredItems: PatientQueueItem[] = attentionFiltered.flatMap(
    (relationship) => {
      const events = attentionByPatient.get(relationship.patient.id) ?? [];
      if (events.length === 0) {
        return [];
      }
      const { primary, summary, summaries } = summarizeAttention(events);
      return [
        {
          patientId: relationship.patient.id,
          actionCounts: patientActions.get(relationship.patient.id)?.counts,
          displayName:
            relationship.patient.name ??
            relationship.patient.email ??
            fallbackDictionary.supportWorkspace.layout.fallbackPatientName,
          diagnosis:
            profileMap.get(relationship.patient.id)?.primaryDiagnosis ?? null,
          attention: {
            primaryReason: primary.reason,
            severity: primary.severity,
            detectedAt: primary.detectedAt.toISOString(),
            summary,
            summaries,
            reasons: Array.from(
              new Set(events.map((event) => event.reason)),
            ) as AttentionReason[],
          },
          unreadCounts: {
            messages: unreadCounts.get(relationship.patient.id) ?? 0,
            tasks: todoCounts.get(relationship.patient.id) ?? 0,
            documents: documentCounts.get(relationship.patient.id) ?? 0,
          },
        },
      ];
    },
  );

  const resolvedSort = resolveSort(sort);
  const sortedItems = [...filteredItems].sort(queueComparator(resolvedSort));
  const totalEntries = sortedItems.length;
  const totalPages =
    totalEntries === 0 ? 1 : Math.max(1, Math.ceil(totalEntries / pageSize));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const offset = (safePage - 1) * pageSize;
  const items = sortedItems.slice(offset, offset + pageSize);

  return {
    items,
    total: totalEntries,
    page: safePage,
    pageSize,
    filters: QUICK_FILTERS.map(({ predicate, ...option }) => option),
    activeFilter: filterConfig.value,
    sort: resolvedSort,
    metrics: buildQueueMetrics(acceptedRelationships, attentionByPatient),
  };
}

function resolveSort(value: QueueSortOption | null): QueueSortOption {
  return value && ["attention", "severity", "unread", "name"].includes(value)
    ? value
    : "attention";
}

function queueComparator(sort: QueueSortOption) {
  return (left: PatientQueueItem, right: PatientQueueItem) => {
    let delta = 0;
    if (sort === "attention") {
      delta =
        Date.parse(right.attention.detectedAt) -
        Date.parse(left.attention.detectedAt);
    } else if (sort === "severity") {
      delta =
        SEVERITY_SCORE[right.attention.severity] -
        SEVERITY_SCORE[left.attention.severity];
    } else if (sort === "unread") {
      const unreadTotal = (item: PatientQueueItem) =>
        item.unreadCounts.messages +
        item.unreadCounts.tasks +
        item.unreadCounts.documents;
      delta = unreadTotal(right) - unreadTotal(left);
    } else {
      delta = left.displayName.localeCompare(right.displayName);
    }

    return (
      delta ||
      left.displayName.localeCompare(right.displayName) ||
      left.patientId.localeCompare(right.patientId)
    );
  };
}

function buildQueueMetrics(
  relationships: Awaited<ReturnType<typeof getCaregiverPatients>>,
  attentionByPatient: Map<string, QueueEvent[]>,
): SupportQueueMetrics {
  const eventSets = relationships
    .map(
      (relationship) => attentionByPatient.get(relationship.patient.id) ?? [],
    )
    .filter((events) => events.length > 0);
  return {
    total: eventSets.length,
    highPriority: eventSets.filter((events) =>
      events.some(
        (event) => event.severity === "high" || event.severity === "critical",
      ),
    ).length,
    unreadMessages: eventSets.filter((events) =>
      events.some((event) => event.reason === "unread_message"),
    ).length,
    pendingInvites: eventSets.filter((events) =>
      events.some((event) => event.reason === "pending_invite"),
    ).length,
  };
}

async function fetchAttentionEvents(
  patientIds: string[],
): Promise<QueueEvent[]> {
  if (patientIds.length === 0) return [];

  const rows = await db
    .select({
      id: patientAttentionEvents.id,
      patientId: patientAttentionEvents.patientId,
      reason: patientAttentionEvents.reason,
      severity: patientAttentionEvents.severity,
      detectedAt: patientAttentionEvents.detectedAt,
      status: patientAttentionEvents.status,
      metadata: patientAttentionEvents.metadata,
    })
    .from(patientAttentionEvents)
    .where(
      and(
        sql`${patientAttentionEvents.patientId} IN (SELECT value FROM json_each(${JSON.stringify(patientIds)}))`,
        eq(patientAttentionEvents.status, "open"),
      ),
    );

  const events: QueueEvent[] = [];
  for (const row of rows) {
    if (!isAttentionReason(row.reason)) {
      continue;
    }
    const severity = (row.severity ?? "medium") as AttentionSeverity;
    const metadata =
      typeof row.metadata === "string"
        ? safeJsonParse<Record<string, unknown>>(row.metadata)
        : undefined;
    events.push({
      id: row.id,
      patientId: row.patientId,
      reason: row.reason,
      severity,
      detectedAt: row.detectedAt ?? new Date(),
      metadata,
    });
  }
  return events;
}

async function fetchUnreadCounts({
  caregiverId,
  patientIds,
}: {
  caregiverId: string;
  patientIds: string[];
}): Promise<Map<string, number>> {
  if (patientIds.length === 0) return new Map();

  const rows = await db
    .select({
      patientId: messageThreads.patientId,
      unread: sql<number>`SUM(${messageThreads.unreadCountCaregiver})`.as(
        "unread",
      ),
    })
    .from(messageThreads)
    .where(
      and(
        eq(messageThreads.caregiverId, caregiverId),
        sql`${messageThreads.patientId} IN (SELECT value FROM json_each(${JSON.stringify(patientIds)}))`,
      ),
    )
    .groupBy(messageThreads.patientId);

  return new Map(rows.map((row) => [row.patientId, Number(row.unread ?? 0)]));
}

async function fetchTodoCounts(
  patientIds: string[],
): Promise<Map<string, number>> {
  if (patientIds.length === 0) return new Map();
  const rows = await db
    .select({
      patientId: todo.patientId,
    })
    .from(todo)
    .where(
      and(
        sql`${todo.patientId} IN (SELECT value FROM json_each(${JSON.stringify(patientIds)}))`,
        eq(todo.completed, false),
        isNull(todo.deletedAt),
      ),
    );
  const map = new Map<string, number>();
  rows.forEach((row) => {
    map.set(row.patientId, (map.get(row.patientId) ?? 0) + 1);
  });
  return map;
}

async function fetchDocumentCounts(
  patientIds: string[],
): Promise<Map<string, number>> {
  if (patientIds.length === 0) return new Map();
  const rows = await db
    .select({
      patientId: documents.patientId,
    })
    .from(documents)
    .where(
      and(
        sql`${documents.patientId} IN (SELECT value FROM json_each(${JSON.stringify(patientIds)}))`,
        inArray(documents.status, ["pending", "processing", "failed"]),
      ),
    );
  const map = new Map<string, number>();
  rows.forEach((row) => {
    map.set(row.patientId, (map.get(row.patientId) ?? 0) + 1);
  });
  return map;
}

async function fetchPatientProfiles(patientIds: string[]) {
  if (patientIds.length === 0) {
    return new Map<string, { primaryDiagnosis: string | null }>();
  }
  const rows = await db
    .select({
      patientId: patientProfiles.patientId,
      primaryDiagnosis: patientProfiles.primaryDiagnosis,
    })
    .from(patientProfiles)
    .where(
      sql`${patientProfiles.patientId} IN (SELECT value FROM json_each(${JSON.stringify(patientIds)}))`,
    );
  return new Map(rows.map((row) => [row.patientId, row]));
}

function groupAttentionByPatient(events: QueueEvent[]) {
  const map = new Map<string, QueueEvent[]>();
  events.forEach((event) => {
    const existing = map.get(event.patientId) ?? [];
    existing.push(event);
    map.set(event.patientId, existing);
  });
  return map;
}

function summarizeAttention(events: QueueEvent[]) {
  const sorted = [...events].sort((a, b) => {
    const severityDelta =
      SEVERITY_SCORE[b.severity] - SEVERITY_SCORE[a.severity];
    if (severityDelta !== 0) return severityDelta;
    return (b.detectedAt?.getTime?.() ?? 0) - (a.detectedAt?.getTime?.() ?? 0);
  });
  const primary = sorted[0];
  if (!primary) {
    throw new Error("attention_events_required");
  }
  const summaries = sorted
    .map((event) => buildSummaryEntry(event))
    .filter(Boolean)
    .slice(0, 3) as AttentionSummaryEntry[];
  const summary = formatSummaryEntries(summaries, primary.reason);
  return {
    primary,
    summary,
    summaries,
  };
}

function buildSummaryEntry(event: QueueEvent): AttentionSummaryEntry | null {
  switch (event.reason) {
    case "unread_message": {
      const count = Number(event.metadata?.unreadCount ?? 0);
      return { reason: event.reason, count: count > 0 ? count : undefined };
    }
    case "overdue_todo": {
      const count = Number(event.metadata?.todoCount ?? 0);
      return { reason: event.reason, count: count > 0 ? count : undefined };
    }
    case "new_document": {
      const count = Number(event.metadata?.documentCount ?? 0);
      return { reason: event.reason, count: count > 0 ? count : undefined };
    }
    default:
      return { reason: event.reason };
  }
}

function formatSummaryEntries(
  entries: AttentionSummaryEntry[],
  fallbackReason: AttentionReason,
): string {
  const translations =
    fallbackDictionary.supportWorkspace.queue.attentionSummary;
  const attentionLabels =
    fallbackDictionary.supportWorkspace.queue.attentionReasons;
  if (entries.length === 0) {
    const fallbackConfig = getAttentionConfig(
      fallbackReason,
      fallbackDictionary,
    );
    return fallbackConfig.description;
  }
  const formatted = entries.map((entry) => {
    const translation = translations[entry.reason];
    if (entry.count && entry.count > 0 && translation) {
      if (
        entry.count === 1 &&
        "singular" in translation &&
        translation.singular
      ) {
        return translation.singular;
      }
      if ("pluralTemplate" in translation && translation.pluralTemplate) {
        return translation.pluralTemplate.replace("{count}", `${entry.count}`);
      }
    }
    return (
      translation?.label ??
      attentionLabels[entry.reason] ??
      getAttentionConfig(entry.reason, fallbackDictionary).label
    );
  });
  return formatted.join(" • ");
}

function safeJsonParse<T>(value: string): T | undefined {
  try {
    return JSON.parse(value) as T;
  } catch {
    return undefined;
  }
}

function resolveFilter(
  value: SupportQueueQuickFilterValue,
): QuickFilterDefinition {
  const match = QUICK_FILTERS.find((entry) => entry.value === value);
  const fallback = QUICK_FILTERS[0];
  if (!fallback) {
    throw new Error("quick_filters_unconfigured");
  }
  return match ?? fallback;
}
