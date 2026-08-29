import type { Env } from "@workers/shared/bindings";
import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import {
  CAREGIVER_ROLE_VALUES,
  type CaregiverRole,
  isCaregiverRole,
  isPatientRole,
  mapCaregiverAccessLevelToRole,
  resolveCaregiverAccessLevel,
} from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  getFullErrorDetails,
  retryDbOperation,
} from "~/lib/database/retry.server";
import { patientCaregivers, user } from "~/lib/database/schema";
import { deleteAccountR2Artifacts } from "~/lib/services/account-data-deletion.server";
import type {
  CaregiverAccessLevel,
  CaregiverRelationshipStatus,
} from "~/lib/services/caregiver-access.server";
import { softDeleteOwnedProxyPatients } from "~/lib/services/proxy-patient.server";
import { logger } from "~/lib/utils/logger.server";

const SUPPORT_INVITE_DAYS = 14;

export type AdminCaregiverErrorCode =
  | "caregiver-delete-failed"
  | "caregiver-load-failed"
  | "caregiver-not-found"
  | "connection-already-exists"
  | "connection-load-failed"
  | "connection-not-found"
  | "email-already-exists"
  | "email-already-in-use"
  | "invalid-role"
  | "patient-email-not-patient"
  | "patient-email-required"
  | "patient-not-found";

const ADMIN_CAREGIVER_ERROR_STATUS: Record<AdminCaregiverErrorCode, number> = {
  "caregiver-delete-failed": 500,
  "caregiver-load-failed": 500,
  "caregiver-not-found": 404,
  "connection-already-exists": 409,
  "connection-load-failed": 500,
  "connection-not-found": 404,
  "email-already-exists": 409,
  "email-already-in-use": 409,
  "invalid-role": 400,
  "patient-email-not-patient": 400,
  "patient-email-required": 400,
  "patient-not-found": 404,
};

export function isAdminCaregiverErrorCode(
  value: string,
): value is AdminCaregiverErrorCode {
  return value in ADMIN_CAREGIVER_ERROR_STATUS;
}

export function getAdminCaregiverErrorStatus(code: AdminCaregiverErrorCode) {
  return ADMIN_CAREGIVER_ERROR_STATUS[code];
}

export type AdminCaregiverStats = {
  active: number;
  pending: number;
};

export type AdminCaregiverSummary = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: CaregiverRole;
  isProfessional: boolean;
  banned: boolean;
  createdAt: Date;
  updatedAt: Date;
  patients: AdminCaregiverStats;
};

export type AdminCaregiverConnection = {
  id: string;
  patientId: string;
  patientName: string;
  patientEmail: string;
  status: CaregiverRelationshipStatus;
  accessLevel: CaregiverAccessLevel;
  relationship: string | null;
  invitedAt: Date;
  acceptedAt: Date | null;
  revokedAt: Date | null;
  updatedAt: Date;
};

export type AdminCaregiverDetail = AdminCaregiverSummary & {
  professionalGrantedBy: string | null;
  professionalGrantedAt: Date | null;
  professionalGrantedByName: string | null;
  connections: AdminCaregiverConnection[];
};

export type CreateAdminCaregiverInput = {
  name: string;
  email: string;
  role: CaregiverRole;
};

export type UpdateAdminCaregiverInput = {
  caregiverId: string;
  adminId: string;
  name?: string;
  email?: string;
  role?: CaregiverRole;
  isProfessional?: boolean;
};

export type CreateCaregiverConnectionInput = {
  caregiverId: string;
  patientEmail: string;
  accessLevel: CaregiverAccessLevel;
  relationship?: string | null;
  status?: CaregiverRelationshipStatus;
  actorId: string;
};

export type UpdateCaregiverConnectionInput = {
  caregiverId: string;
  relationshipId: string;
  accessLevel?: CaregiverAccessLevel;
  status?: CaregiverRelationshipStatus;
  relationship?: string | null;
};

export type RemoveCaregiverConnectionInput = {
  caregiverId: string;
  relationshipId: string;
};

type CaregiverRow = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  role: string;
  isProfessional: boolean;
  professionalGrantedBy: string | null;
  professionalGrantedAt: Date | null;
  banned: boolean;
  createdAt: Date;
  updatedAt: Date;
};

export async function listAdminCaregivers(): Promise<AdminCaregiverSummary[]> {
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      role: user.role,
      isProfessional: user.isProfessional,
      banned: user.banned,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    })
    .from(user)
    .where(inArray(user.role, CAREGIVER_ROLE_VALUES))
    .orderBy(desc(user.createdAt));

  const counts = await fetchPatientCounts(rows.map((row) => row.id));

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: Boolean(row.emailVerified),
    role: row.role as CaregiverRole,
    isProfessional: Boolean(row.isProfessional),
    banned: Boolean(row.banned),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    patients: counts.get(row.id) ?? { active: 0, pending: 0 },
  }));
}

export async function getAdminCaregiver(
  caregiverId: string,
): Promise<AdminCaregiverDetail | null> {
  const row = await fetchCaregiverRow(caregiverId);
  if (!row) {
    return null;
  }

  const counts = await fetchPatientCounts([caregiverId]);
  const grantingAdmin = row.professionalGrantedBy
    ? await db.query.user.findFirst({
        columns: { name: true },
        where: eq(user.id, row.professionalGrantedBy),
      })
    : null;
  const summary: AdminCaregiverSummary = {
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: Boolean(row.emailVerified),
    role: row.role as CaregiverRole,
    isProfessional: Boolean(row.isProfessional),
    banned: Boolean(row.banned),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    patients: counts.get(row.id) ?? { active: 0, pending: 0 },
  };

  const connections = await listCaregiverConnections(caregiverId);

  return {
    ...summary,
    professionalGrantedBy: row.professionalGrantedBy,
    professionalGrantedAt: row.professionalGrantedAt,
    professionalGrantedByName: grantingAdmin?.name ?? null,
    connections,
  };
}

export async function createAdminCaregiver(
  input: CreateAdminCaregiverInput,
): Promise<AdminCaregiverDetail> {
  const email = normalizeEmail(input.email);
  const existing = await db.query.user.findFirst({
    where: eq(user.email, email),
  });
  if (existing) {
    throw new Error("email-already-exists");
  }

  if (!isCaregiverRole(input.role)) {
    throw new Error("invalid-role");
  }

  const now = new Date();
  const caregiverId = crypto.randomUUID();

  await db.insert(user).values({
    id: caregiverId,
    name: input.name.trim(),
    email,
    emailVerified: true,
    role: input.role,
    banned: false,
    banReason: null,
    banExpires: null,
    image: null,
    createdAt: now,
    updatedAt: now,
  });

  const detail = await getAdminCaregiver(caregiverId);
  if (!detail) {
    throw new Error("caregiver-load-failed");
  }
  return detail;
}

export async function updateAdminCaregiver(
  input: UpdateAdminCaregiverInput,
): Promise<AdminCaregiverDetail> {
  const existing = await fetchCaregiverRow(input.caregiverId);
  if (!existing) {
    throw new Error("caregiver-not-found");
  }

  const updates: Partial<typeof user.$inferInsert> = {};

  if (input.name !== undefined) {
    updates.name = input.name.trim();
  }

  if (input.email !== undefined) {
    const email = normalizeEmail(input.email);
    if (email !== existing.email) {
      const emailOwner = await db.query.user.findFirst({
        where: eq(user.email, email),
      });
      if (emailOwner) {
        throw new Error("email-already-in-use");
      }
    }
    updates.email = email;
  }

  if (input.role !== undefined) {
    if (!isCaregiverRole(input.role)) {
      throw new Error("invalid-role");
    }
    updates.role = input.role;
  }

  if (input.isProfessional !== undefined) {
    if (input.isProfessional) {
      updates.isProfessional = true;
      updates.professionalGrantedBy = input.adminId;
      updates.professionalGrantedAt = new Date();
    } else {
      updates.isProfessional = false;
      updates.professionalGrantedBy = null;
      updates.professionalGrantedAt = null;
    }
  }

  const now = new Date();
  await db
    .update(user)
    .set({
      ...updates,
      updatedAt: now,
    })
    .where(eq(user.id, input.caregiverId));

  const detail = await getAdminCaregiver(input.caregiverId);
  if (!detail) {
    throw new Error("caregiver-load-failed");
  }
  return detail;
}

export async function deleteAdminCaregiver(
  caregiverId: string,
  env: Env,
): Promise<void> {
  const existing = await fetchCaregiverRow(caregiverId);
  if (!existing) {
    throw new Error("caregiver-not-found");
  }

  try {
    await softDeleteOwnedProxyPatients(caregiverId, "owner_deleted");
    await deleteAccountR2Artifacts({ accountId: caregiverId, env });

    // Pre-delete heavy cascade chains before removing the user.
    const cleanupStatements = [
      sql`DELETE FROM message_threads WHERE caregiver_id = ${caregiverId}`,
      sql`DELETE FROM patient_caregivers WHERE caregiver_id = ${caregiverId}`,
      sql`DELETE FROM todo WHERE user_id = ${caregiverId} OR created_by = ${caregiverId}`,
    ];
    for (const statement of cleanupStatements) {
      await retryDbOperation(() => db.run(statement));
    }

    await retryDbOperation(() =>
      db.delete(user).where(eq(user.id, caregiverId)),
    );
  } catch (error) {
    logger.error("Admin caregiver deletion failed", {
      caregiverId,
      error: getFullErrorDetails(error),
    });
    throw new Error("caregiver-delete-failed");
  }
}

export async function addCaregiverConnection(
  input: CreateCaregiverConnectionInput,
): Promise<AdminCaregiverConnection> {
  const caregiver = await fetchCaregiverRow(input.caregiverId);
  if (!caregiver) {
    throw new Error("caregiver-not-found");
  }

  const patientEmail = normalizeEmail(input.patientEmail);
  if (!patientEmail) {
    throw new Error("patient-email-required");
  }

  const patient = await db.query.user.findFirst({
    where: eq(user.email, patientEmail),
  });

  if (!patient) {
    throw new Error("patient-not-found");
  }

  if (!isPatientRole(patient.role)) {
    throw new Error("patient-email-not-patient");
  }

  const existingRelationship = await db.query.patientCaregivers.findFirst({
    where: and(
      eq(patientCaregivers.patientId, patient.id),
      eq(patientCaregivers.caregiverId, input.caregiverId),
    ),
  });

  if (existingRelationship && existingRelationship.deletedAt === null) {
    throw new Error("connection-already-exists");
  }

  const now = new Date();
  const status = input.status ?? "pending";
  const updates = {
    status,
    relationship: normalizeNullable(input.relationship),
    accessLevel: input.accessLevel,
    role: mapCaregiverAccessLevelToRole(input.accessLevel),
    manageConfirmedAt: null,
    manageConfirmedBy: null,
    invitationExpiresAt:
      status === "pending" ? addDays(now, SUPPORT_INVITE_DAYS) : null,
    invitedBy: input.actorId,
    invitedAt: now,
    acceptedAt: status === "accepted" ? now : null,
    revokedAt: status === "revoked" ? now : null,
    deletedAt: null,
    updatedAt: now,
  } satisfies Partial<typeof patientCaregivers.$inferInsert>;

  const relationshipId = existingRelationship?.id ?? crypto.randomUUID();

  if (existingRelationship) {
    await db
      .update(patientCaregivers)
      .set(updates)
      .where(eq(patientCaregivers.id, existingRelationship.id));
  } else {
    await db.insert(patientCaregivers).values({
      id: relationshipId,
      patientId: patient.id,
      caregiverId: input.caregiverId,
      featureFlags: null,
      lastAccessedAt: null,
      createdAt: now,
      ...updates,
    });
  }

  const connections = await listCaregiverConnections(input.caregiverId);
  const latest = connections.find((item) => item.id === relationshipId);
  if (!latest) {
    throw new Error("connection-load-failed");
  }

  return latest;
}

export async function updateCaregiverConnection(
  input: UpdateCaregiverConnectionInput,
): Promise<AdminCaregiverConnection> {
  const relationship = await db.query.patientCaregivers.findFirst({
    where: eq(patientCaregivers.id, input.relationshipId),
  });

  if (!relationship || relationship.caregiverId !== input.caregiverId) {
    throw new Error("connection-not-found");
  }

  const now = new Date();
  const updates: Partial<typeof patientCaregivers.$inferInsert> = {
    updatedAt: now,
  };

  if (input.relationship !== undefined) {
    updates.relationship = normalizeNullable(input.relationship);
  }

  if (input.accessLevel) {
    updates.accessLevel = input.accessLevel;
    updates.role = mapCaregiverAccessLevelToRole(input.accessLevel);
    updates.manageConfirmedAt = null;
    updates.manageConfirmedBy = null;
  }

  if (input.status && input.status !== relationship.status) {
    updates.status = input.status;
    if (input.status === "pending") {
      updates.invitedAt = now;
      updates.invitationExpiresAt = addDays(now, SUPPORT_INVITE_DAYS);
      updates.acceptedAt = null;
      updates.revokedAt = null;
      updates.deletedAt = null;
    } else if (input.status === "accepted") {
      updates.acceptedAt = now;
      updates.revokedAt = null;
      updates.deletedAt = null;
      updates.invitationExpiresAt = null;
    } else if (input.status === "revoked") {
      updates.revokedAt = now;
      updates.manageConfirmedAt = null;
      updates.manageConfirmedBy = null;
    }
  }

  await db
    .update(patientCaregivers)
    .set(updates)
    .where(eq(patientCaregivers.id, input.relationshipId));

  const connections = await listCaregiverConnections(input.caregiverId);
  const updated = connections.find((item) => item.id === input.relationshipId);
  if (!updated) {
    throw new Error("connection-load-failed");
  }

  return updated;
}

export async function removeCaregiverConnection(
  input: RemoveCaregiverConnectionInput,
): Promise<void> {
  const relationship = await db.query.patientCaregivers.findFirst({
    where: eq(patientCaregivers.id, input.relationshipId),
  });

  if (!relationship || relationship.caregiverId !== input.caregiverId) {
    throw new Error("connection-not-found");
  }

  const now = new Date();
  await db
    .update(patientCaregivers)
    .set({
      status: "revoked",
      deletedAt: now,
      revokedAt: now,
      updatedAt: now,
    })
    .where(eq(patientCaregivers.id, input.relationshipId));
}

export async function listCaregiverConnections(
  caregiverId: string,
): Promise<AdminCaregiverConnection[]> {
  const rows = await db
    .select({
      id: patientCaregivers.id,
      patientId: patientCaregivers.patientId,
      patientName: user.name,
      patientEmail: user.email,
      status: patientCaregivers.status,
      role: patientCaregivers.role,
      accessLevel: patientCaregivers.accessLevel,
      relationship: patientCaregivers.relationship,
      invitedAt: patientCaregivers.invitedAt,
      acceptedAt: patientCaregivers.acceptedAt,
      revokedAt: patientCaregivers.revokedAt,
      updatedAt: patientCaregivers.updatedAt,
    })
    .from(patientCaregivers)
    .innerJoin(user, eq(patientCaregivers.patientId, user.id))
    .where(
      and(
        eq(patientCaregivers.caregiverId, caregiverId),
        isNull(patientCaregivers.deletedAt),
      ),
    )
    .orderBy(desc(patientCaregivers.createdAt));

  return rows.map((row) => ({
    id: row.id,
    patientId: row.patientId,
    patientName: row.patientName,
    patientEmail: row.patientEmail,
    status: row.status as CaregiverRelationshipStatus,
    accessLevel: resolveCaregiverAccessLevel({
      role: row.role,
      accessLevel: row.accessLevel,
    }) as CaregiverAccessLevel,
    relationship: row.relationship,
    invitedAt: row.invitedAt,
    acceptedAt: row.acceptedAt ?? null,
    revokedAt: row.revokedAt ?? null,
    updatedAt: row.updatedAt,
  }));
}

async function fetchCaregiverRow(
  caregiverId: string,
): Promise<CaregiverRow | null> {
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      role: user.role,
      isProfessional: user.isProfessional,
      professionalGrantedBy: user.professionalGrantedBy,
      professionalGrantedAt: user.professionalGrantedAt,
      banned: user.banned,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    })
    .from(user)
    .where(
      and(eq(user.id, caregiverId), inArray(user.role, CAREGIVER_ROLE_VALUES)),
    )
    .limit(1);

  return rows.at(0) ?? null;
}

async function fetchPatientCounts(caregiverIds: string[]) {
  if (caregiverIds.length === 0) {
    return new Map<string, AdminCaregiverStats>();
  }

  const uniqueIds = Array.from(new Set(caregiverIds));

  const rows = await db
    .select({
      caregiverId: patientCaregivers.caregiverId,
      activeCount:
        sql<number>`sum(CASE WHEN ${patientCaregivers.status} = 'accepted' AND ${patientCaregivers.deletedAt} IS NULL THEN 1 ELSE 0 END)`.as(
          "activeCount",
        ),
      pendingCount:
        sql<number>`sum(CASE WHEN ${patientCaregivers.status} = 'pending' AND ${patientCaregivers.deletedAt} IS NULL THEN 1 ELSE 0 END)`.as(
          "pendingCount",
        ),
    })
    .from(patientCaregivers)
    .where(inArray(patientCaregivers.caregiverId, uniqueIds))
    .groupBy(patientCaregivers.caregiverId);

  return rows.reduce<Map<string, AdminCaregiverStats>>((map, row) => {
    map.set(row.caregiverId, {
      active: Number(row.activeCount ?? 0),
      pending: Number(row.pendingCount ?? 0),
    });
    return map;
  }, new Map());
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function normalizeNullable(value: string | null | undefined) {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function addDays(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
