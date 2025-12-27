import { and, desc, eq, gte, inArray, lte, sql } from "drizzle-orm";
import type { UserRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { supportAuditEntries, user as users } from "~/lib/database/schema";
import { en } from "~/lib/i18n/locales/en";
import {
  type AuditLogCsvHeadersCopy,
  type AuditLogDescriptionCopy,
  type AuditMetadata,
  getAuditDescription,
  parseAuditMetadata,
} from "~/lib/services/audit-log.server";

/**
 * Admin audit entry with full details
 */
export type AdminAuditEntry = {
  id: string;
  action: string;
  description: string;
  resourceType: string;
  resourceId: string | null;
  createdAt: string;
  actorId: string;
  actorName: string | null;
  actorEmail: string | null;
  actorRole: UserRole | null;
  patientId: string;
  patientName: string | null;
  patientEmail: string | null;
  metadata: AuditMetadata | null;
};

/**
 * Advanced filters for admin audit queries
 */
export type AdminAuditFilters = {
  // Time range
  startDate?: Date;
  endDate?: Date;

  // Actor filters
  actorId?: string;
  actorRole?: UserRole;
  actorEmail?: string;

  // Patient filters
  patientId?: string;
  patientEmail?: string;

  // Action filters
  action?: string;
  actions?: string[];
  resourceType?: string;
  resourceTypes?: string[];

  // Search
  searchTerm?: string; // Searches actor name, patient name, resource ID

  // Pagination
  limit?: number;
  offset?: number;
};

/**
 * Audit query results with pagination info
 */
export type AdminAuditResult = {
  entries: AdminAuditEntry[];
  total: number;
  limit: number;
  offset: number;
  hasMore: boolean;
};

/**
 * Get audit entries with advanced filtering (admin only)
 */
export async function getAdminAuditEntries(
  filters: AdminAuditFilters = {},
  options?: { descriptionCopy?: AuditLogDescriptionCopy },
): Promise<AdminAuditResult> {
  const limit = filters.limit ?? 50;
  const offset = filters.offset ?? 0;

  // Build where conditions
  const conditions = [];

  // Time range
  if (filters.startDate) {
    conditions.push(gte(supportAuditEntries.createdAt, filters.startDate));
  }
  if (filters.endDate) {
    conditions.push(lte(supportAuditEntries.createdAt, filters.endDate));
  }

  // Actor filters
  if (filters.actorId) {
    conditions.push(eq(supportAuditEntries.actorId, filters.actorId));
  }

  // Patient filters
  if (filters.patientId) {
    conditions.push(eq(supportAuditEntries.patientId, filters.patientId));
  }

  // Action filters
  if (filters.action) {
    conditions.push(eq(supportAuditEntries.action, filters.action));
  }
  if (filters.actions && filters.actions.length > 0) {
    conditions.push(inArray(supportAuditEntries.action, filters.actions));
  }

  // Resource type filters
  if (filters.resourceType) {
    conditions.push(eq(supportAuditEntries.resourceType, filters.resourceType));
  }
  if (filters.resourceTypes && filters.resourceTypes.length > 0) {
    conditions.push(
      inArray(supportAuditEntries.resourceType, filters.resourceTypes),
    );
  }

  // Get total count
  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(supportAuditEntries)
    .where(conditions.length > 0 ? and(...conditions) : undefined);

  const total = countResult[0]?.count ?? 0;

  // Fetch entries with joins
  const query = db
    .select({
      id: supportAuditEntries.id,
      action: supportAuditEntries.action,
      resourceType: supportAuditEntries.resourceType,
      resourceId: supportAuditEntries.resourceId,
      metadata: supportAuditEntries.metadata,
      createdAt: supportAuditEntries.createdAt,
      actorId: supportAuditEntries.actorId,
      patientId: supportAuditEntries.patientId,
      actorName: users.name,
      actorEmail: users.email,
      actorRole: users.role,
    })
    .from(supportAuditEntries)
    .leftJoin(users, eq(supportAuditEntries.actorId, users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(supportAuditEntries.createdAt))
    .limit(limit)
    .offset(offset);

  const rows = await query;

  // Get patient info for each entry (batch query)
  const patientIds = [...new Set(rows.map((r) => r.patientId).filter(Boolean))];
  const patients =
    patientIds.length === 0
      ? []
      : await db
          .select({
            id: users.id,
            name: users.name,
            email: users.email,
          })
          .from(users)
          .where(
            patientIds.length === 1 && patientIds[0]
              ? eq(users.id, patientIds[0])
              : inArray(users.id, patientIds),
          );

  const patientMap = new Map(patients.map((p) => [p.id, p]));

  // Format entries
  const entries: AdminAuditEntry[] = rows.map((row) => {
    const metadata = parseAuditMetadata(row.metadata);
    const description = getAuditDescription(
      row.action,
      row.resourceType,
      metadata,
      options?.descriptionCopy,
    );
    const patient = patientMap.get(row.patientId);

    return {
      id: row.id,
      action: row.action,
      description,
      resourceType: row.resourceType,
      resourceId: row.resourceId ?? null,
      createdAt: row.createdAt
        ? row.createdAt.toISOString()
        : new Date().toISOString(),
      actorId: row.actorId,
      actorName: row.actorName ?? null,
      actorEmail: row.actorEmail ?? null,
      actorRole: (row.actorRole as UserRole | null) ?? null,
      patientId: row.patientId,
      patientName: patient?.name ?? null,
      patientEmail: patient?.email ?? null,
      metadata,
    };
  });

  return {
    entries,
    total,
    limit,
    offset,
    hasMore: offset + limit < total,
  };
}

/**
 * Export audit entries to CSV format
 */
export function exportAuditToCSV(
  entries: AdminAuditEntry[],
  headersCopy: AuditLogCsvHeadersCopy = en.common.auditLog.csvHeaders,
): string {
  const headers = [
    headersCopy.id,
    headersCopy.timestamp,
    headersCopy.actorName,
    headersCopy.actorEmail,
    headersCopy.actorRole,
    headersCopy.patientName,
    headersCopy.patientEmail,
    headersCopy.action,
    headersCopy.resourceType,
    headersCopy.resourceId,
    headersCopy.description,
  ];

  const rows = entries.map((entry) => [
    entry.id,
    entry.createdAt,
    entry.actorName ?? "",
    entry.actorEmail ?? "",
    entry.actorRole ?? "",
    entry.patientName ?? "",
    entry.patientEmail ?? "",
    entry.action,
    entry.resourceType,
    entry.resourceId ?? "",
    entry.description,
  ]);

  // Escape CSV fields
  const escapeCsvField = (field: string) => {
    if (field.includes(",") || field.includes('"') || field.includes("\n")) {
      return `"${field.replace(/"/g, '""')}"`;
    }
    return field;
  };

  const csvLines = [
    headers.map(escapeCsvField).join(","),
    ...rows.map((row) => row.map(escapeCsvField).join(",")),
  ];

  return csvLines.join("\n");
}

/**
 * Export audit entries to JSON format
 */
export function exportAuditToJSON(entries: AdminAuditEntry[]): string {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      count: entries.length,
      entries,
    },
    null,
    2,
  );
}

/**
 * Get unique actors from audit log
 */
export async function getAuditActors(): Promise<
  Array<{ id: string; name: string | null; email: string | null; role: string }>
> {
  const actors = await db
    .selectDistinct({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
    })
    .from(supportAuditEntries)
    .innerJoin(users, eq(supportAuditEntries.actorId, users.id))
    .orderBy(users.name);

  return actors.map((a) => ({
    id: a.id,
    name: a.name ?? null,
    email: a.email ?? null,
    role: a.role,
  }));
}

/**
 * Get unique actions from audit log
 */
export async function getAuditActions(): Promise<string[]> {
  const results = await db
    .selectDistinct({
      action: supportAuditEntries.action,
    })
    .from(supportAuditEntries);

  return results
    .map((r) => r.action)
    .filter((action): action is string => Boolean(action))
    .sort();
}

/**
 * Get unique resource types from audit log
 */
export async function getAuditResourceTypes(): Promise<string[]> {
  const results = await db
    .selectDistinct({
      resourceType: supportAuditEntries.resourceType,
    })
    .from(supportAuditEntries);

  return results
    .map((r) => r.resourceType)
    .filter((type): type is string => Boolean(type))
    .sort();
}

/**
 * Get audit statistics
 */
export async function getAuditStats(): Promise<{
  totalEntries: number;
  uniqueActors: number;
  uniquePatients: number;
  entriesLast24h: number;
  entriesLast7d: number;
  entriesLast30d: number;
}> {
  const now = new Date();
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const last30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalResult,
    actorsResult,
    patientsResult,
    last24hResult,
    last7dResult,
    last30dResult,
  ] = await Promise.all([
    db.select({ count: sql<number>`count(*)` }).from(supportAuditEntries),
    db
      .select({
        count: sql<number>`count(distinct ${supportAuditEntries.actorId})`,
      })
      .from(supportAuditEntries),
    db
      .select({
        count: sql<number>`count(distinct ${supportAuditEntries.patientId})`,
      })
      .from(supportAuditEntries),
    db
      .select({ count: sql<number>`count(*)` })
      .from(supportAuditEntries)
      .where(gte(supportAuditEntries.createdAt, last24h)),
    db
      .select({ count: sql<number>`count(*)` })
      .from(supportAuditEntries)
      .where(gte(supportAuditEntries.createdAt, last7d)),
    db
      .select({ count: sql<number>`count(*)` })
      .from(supportAuditEntries)
      .where(gte(supportAuditEntries.createdAt, last30d)),
  ]);

  return {
    totalEntries: totalResult[0]?.count ?? 0,
    uniqueActors: actorsResult[0]?.count ?? 0,
    uniquePatients: patientsResult[0]?.count ?? 0,
    entriesLast24h: last24hResult[0]?.count ?? 0,
    entriesLast7d: last7dResult[0]?.count ?? 0,
    entriesLast30d: last30dResult[0]?.count ?? 0,
  };
}
