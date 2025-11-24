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
import { getCaregiverPatients } from "~/lib/services/caregiver-access.server";
import type { PatientQueueItem } from "~/lib/types/support";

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
    label: "All",
    description: "Every patient that currently has an open attention signal.",
    predicate: (events) => events.length > 0,
  },
  {
    value: "unread",
    label: "Unread",
    description: "Patients with unread support messages.",
    predicate: (events) =>
      events.some((event) => event.reason === "unread_message"),
  },
  {
    value: "high",
    label: "High Priority",
    description: "Only show high/critical severity alerts.",
    predicate: (events) =>
      events.some(
        (event) => event.severity === "high" || event.severity === "critical",
      ),
  },
  {
    value: "pending-invite",
    label: "Pending Invites",
    description: "Unaccepted invitations or access changes to follow up on.",
    predicate: (events) =>
      events.some((event) => event.reason === "pending_invite"),
  },
];

type GetSupportQueueArgs = {
  caregiverId: string;
  filter?: SupportQueueQuickFilterValue | null;
  search?: string | null;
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
};

export async function getSupportQueue({
  caregiverId,
  filter = "all",
  search,
  page = 1,
  pageSize = 25,
}: GetSupportQueueArgs): Promise<QueueResult> {
  const relationships = await getCaregiverPatients(caregiverId);
  const acceptedRelationships = relationships.filter(
    (relationship) => relationship.status === "accepted",
  );

  const normalizedSearch = search?.toLowerCase().trim();
  const searchFiltered = normalizedSearch
    ? acceptedRelationships.filter(({ patient }) => {
        const haystack =
          `${patient.name ?? ""} ${patient.email ?? ""}`.toLowerCase();
        return haystack.includes(normalizedSearch);
      })
    : acceptedRelationships;

  const allPatientIds = searchFiltered.map(
    (relationship) => relationship.patient.id,
  );

  const attentionEvents = await fetchAttentionEvents(allPatientIds);
  const attentionByPatient = groupAttentionByPatient(attentionEvents);

  const filterConfig = resolveFilter(filter ?? "all");

  const attentionFiltered = searchFiltered.filter((relationship) =>
    filterConfig.predicate(
      attentionByPatient.get(relationship.patient.id) ?? [],
    ),
  );

  const totalEntries = attentionFiltered.length;
  const totalPages =
    totalEntries === 0 ? 1 : Math.max(1, Math.ceil(totalEntries / pageSize));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const offset = (safePage - 1) * pageSize;
  const paginatedRelationships = attentionFiltered.slice(
    offset,
    offset + pageSize,
  );
  const paginatedPatientIds = paginatedRelationships.map(
    (relationship) => relationship.patient.id,
  );

  // Optimize: Fetch all data in parallel instead of sequentially
  const [unreadCounts, profileMap, todoCounts, documentCounts] =
    await Promise.all([
      fetchUnreadCounts({
        caregiverId,
        patientIds: paginatedPatientIds,
      }),
      fetchPatientProfiles(paginatedPatientIds),
      fetchTodoCounts(paginatedPatientIds),
      fetchDocumentCounts(paginatedPatientIds),
    ]);

  const items: PatientQueueItem[] = paginatedRelationships.flatMap(
    (relationship) => {
      const events = attentionByPatient.get(relationship.patient.id) ?? [];
      if (events.length === 0) {
        return [];
      }
      const { primary, summary } = summarizeAttention(events);
      return [
        {
          patientId: relationship.patient.id,
          displayName:
            relationship.patient.name ??
            relationship.patient.email ??
            "Patient",
          diagnosis:
            profileMap.get(relationship.patient.id)?.primaryDiagnosis ?? null,
          attention: {
            primaryReason: primary.reason,
            severity: primary.severity,
            detectedAt: primary.detectedAt.toISOString(),
            summary,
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

  return {
    items,
    total: totalEntries,
    page: safePage,
    pageSize,
    filters: QUICK_FILTERS.map(({ predicate, ...option }) => option),
    activeFilter: filterConfig.value,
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
        inArray(patientAttentionEvents.patientId, patientIds),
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
        inArray(messageThreads.patientId, patientIds),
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
        inArray(todo.patientId, patientIds),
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
        inArray(documents.patientId, patientIds),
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
    .where(inArray(patientProfiles.patientId, patientIds));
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
    throw new Error("summarizeAttention requires at least one event.");
  }
  const summary = sorted
    .map((event) => summarizeEvent(event))
    .filter(Boolean)
    .slice(0, 3)
    .join(" • ");
  return {
    primary,
    summary: summary || getAttentionConfig(primary.reason).description,
  };
}

function summarizeEvent(event: QueueEvent): string {
  const config = getAttentionConfig(event.reason);
  switch (event.reason) {
    case "unread_message": {
      const count = Number(event.metadata?.unreadCount ?? 0);
      if (count > 0) {
        return `${count} unread message${count === 1 ? "" : "s"}`;
      }
      return config.label;
    }
    case "overdue_todo": {
      const count = Number(event.metadata?.todoCount ?? 0);
      if (count > 0) {
        return `${count} overdue task${count === 1 ? "" : "s"}`;
      }
      return config.label;
    }
    case "new_document": {
      const count = Number(event.metadata?.documentCount ?? 0);
      if (count > 0) {
        return `${count} new document${count === 1 ? "" : "s"}`;
      }
      return config.label;
    }
    default:
      return config.label;
  }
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
    throw new Error("No quick filters configured");
  }
  return match ?? fallback;
}
