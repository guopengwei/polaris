import { and, desc, eq, gte } from "drizzle-orm";
import type { UserRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { supportAuditEntries, user as users } from "~/lib/database/schema";
import {
  type AuditLogDescriptionCopy,
  getAuditDescription,
  parseAuditMetadata,
} from "~/lib/services/audit-log.server";

/**
 * Patient-facing audit entry for display
 */
export type PatientAuditEntry = {
  id: string;
  action: string;
  description: string;
  resourceType: string;
  resourceId: string | null;
  createdAt: string;
  actorName: string | null;
  actorRole: UserRole | null;
};

/**
 * Filters for patient audit entries
 */
export type PatientAuditFilters = {
  timeframe?: "24h" | "7d" | "30d" | "all";
  resourceType?: string;
  limit?: number;
};

/**
 * Get audit entries for a patient's caregivers activities
 * This shows the patient what their caregivers have been doing
 */
export async function getPatientAuditEntries(
  patientId: string,
  filters?: PatientAuditFilters,
  options?: { descriptionCopy?: AuditLogDescriptionCopy },
): Promise<PatientAuditEntry[]> {
  const limit = filters?.limit ?? 50;
  const timeframe = filters?.timeframe ?? "all";

  // Calculate time threshold
  let timeThreshold: Date | null = null;
  if (timeframe !== "all") {
    const now = new Date();
    if (timeframe === "24h") {
      timeThreshold = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    } else if (timeframe === "7d") {
      timeThreshold = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (timeframe === "30d") {
      timeThreshold = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
  }

  // Build query conditions
  const conditions = [eq(supportAuditEntries.patientId, patientId)];

  if (timeThreshold) {
    conditions.push(gte(supportAuditEntries.createdAt, timeThreshold));
  }

  if (filters?.resourceType && filters.resourceType !== "all") {
    conditions.push(eq(supportAuditEntries.resourceType, filters.resourceType));
  }

  // Fetch audit entries
  const entries = await db
    .select({
      id: supportAuditEntries.id,
      action: supportAuditEntries.action,
      resourceType: supportAuditEntries.resourceType,
      resourceId: supportAuditEntries.resourceId,
      metadata: supportAuditEntries.metadata,
      createdAt: supportAuditEntries.createdAt,
      actorName: users.name,
      actorRole: users.role,
    })
    .from(supportAuditEntries)
    .leftJoin(users, eq(supportAuditEntries.actorId, users.id))
    .where(and(...conditions))
    .orderBy(desc(supportAuditEntries.createdAt))
    .limit(limit);

  // Format for display
  return entries.map((entry) => {
    const metadata = parseAuditMetadata(entry.metadata);
    const description = getAuditDescription(
      entry.action,
      entry.resourceType,
      metadata,
      options?.descriptionCopy,
    );

    return {
      id: entry.id,
      action: entry.action,
      description,
      resourceType: entry.resourceType,
      resourceId: entry.resourceId ?? null,
      createdAt: entry.createdAt
        ? entry.createdAt.toISOString()
        : new Date().toISOString(),
      actorName: entry.actorName ?? null,
      actorRole: (entry.actorRole as UserRole | null) ?? null,
    };
  });
}

/**
 * Get audit entries for all patients a caregiver supports
 */
export async function getCaregiverAuditEntries(
  caregiverId: string,
  filters?: PatientAuditFilters,
  options?: { descriptionCopy?: AuditLogDescriptionCopy },
): Promise<PatientAuditEntry[]> {
  const limit = filters?.limit ?? 50;
  const timeframe = filters?.timeframe ?? "all";

  // Calculate time threshold
  let timeThreshold: Date | null = null;
  if (timeframe !== "all") {
    const now = new Date();
    if (timeframe === "24h") {
      timeThreshold = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    } else if (timeframe === "7d") {
      timeThreshold = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (timeframe === "30d") {
      timeThreshold = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }
  }

  // Build query conditions
  const conditions = [eq(supportAuditEntries.actorId, caregiverId)];

  if (timeThreshold) {
    conditions.push(gte(supportAuditEntries.createdAt, timeThreshold));
  }

  if (filters?.resourceType && filters.resourceType !== "all") {
    conditions.push(eq(supportAuditEntries.resourceType, filters.resourceType));
  }

  // Fetch audit entries
  const entries = await db
    .select({
      id: supportAuditEntries.id,
      action: supportAuditEntries.action,
      resourceType: supportAuditEntries.resourceType,
      resourceId: supportAuditEntries.resourceId,
      metadata: supportAuditEntries.metadata,
      createdAt: supportAuditEntries.createdAt,
      actorName: users.name,
      actorRole: users.role,
    })
    .from(supportAuditEntries)
    .leftJoin(users, eq(supportAuditEntries.actorId, users.id))
    .where(and(...conditions))
    .orderBy(desc(supportAuditEntries.createdAt))
    .limit(limit);

  // Format for display
  return entries.map((entry) => {
    const metadata = parseAuditMetadata(entry.metadata);
    const description = getAuditDescription(
      entry.action,
      entry.resourceType,
      metadata,
      options?.descriptionCopy,
    );

    return {
      id: entry.id,
      action: entry.action,
      description,
      resourceType: entry.resourceType,
      resourceId: entry.resourceId ?? null,
      createdAt: entry.createdAt
        ? entry.createdAt.toISOString()
        : new Date().toISOString(),
      actorName: entry.actorName ?? null,
      actorRole: (entry.actorRole as UserRole | null) ?? null,
    };
  });
}

/**
 * Get unique resource types from caregiver's audit entries
 */
export async function getCaregiverAuditResourceTypes(
  caregiverId: string,
): Promise<string[]> {
  const results = await db
    .selectDistinct({
      resourceType: supportAuditEntries.resourceType,
    })
    .from(supportAuditEntries)
    .where(eq(supportAuditEntries.actorId, caregiverId));

  return results
    .map((r) => r.resourceType)
    .filter((type): type is string => Boolean(type))
    .sort();
}

/**
 * Get unique resource types from patient's audit entries
 * Useful for filter dropdowns
 */
export async function getPatientAuditResourceTypes(
  patientId: string,
): Promise<string[]> {
  const results = await db
    .selectDistinct({
      resourceType: supportAuditEntries.resourceType,
    })
    .from(supportAuditEntries)
    .where(eq(supportAuditEntries.patientId, patientId));

  return results
    .map((r) => r.resourceType)
    .filter((type): type is string => Boolean(type))
    .sort();
}

/**
 * Get activity summary stats for a patient
 */
export async function getPatientActivityStats(patientId: string): Promise<{
  last24Hours: number;
  last7Days: number;
  last30Days: number;
  total: number;
}> {
  const now = new Date();
  const last24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const last7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const last30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [count24h, count7d, count30d, countTotal] = await Promise.all([
    db
      .select({ count: supportAuditEntries.id })
      .from(supportAuditEntries)
      .where(
        and(
          eq(supportAuditEntries.patientId, patientId),
          gte(supportAuditEntries.createdAt, last24h),
        ),
      ),
    db
      .select({ count: supportAuditEntries.id })
      .from(supportAuditEntries)
      .where(
        and(
          eq(supportAuditEntries.patientId, patientId),
          gte(supportAuditEntries.createdAt, last7d),
        ),
      ),
    db
      .select({ count: supportAuditEntries.id })
      .from(supportAuditEntries)
      .where(
        and(
          eq(supportAuditEntries.patientId, patientId),
          gte(supportAuditEntries.createdAt, last30d),
        ),
      ),
    db
      .select({ count: supportAuditEntries.id })
      .from(supportAuditEntries)
      .where(eq(supportAuditEntries.patientId, patientId)),
  ]);

  return {
    last24Hours: count24h.length,
    last7Days: count7d.length,
    last30Days: count30d.length,
    total: countTotal.length,
  };
}
