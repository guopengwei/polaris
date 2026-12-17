import type { Env } from "@workers/shared/bindings";
import { and, desc, eq, isNull, sql } from "drizzle-orm";

import { isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  getFullErrorDetails,
  retryDbOperation,
} from "~/lib/database/retry.server";
import {
  documentEntities,
  patientCaregivers,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";
import { deleteAccountR2Artifacts } from "~/lib/services/account-data-deletion.server";
import type {
  CaregiverAccessLevel,
  CaregiverRelationshipStatus,
} from "~/lib/services/caregiver-access.server";
import { updatePatientContextSnapshot } from "~/lib/services/patient-context.server";
import { selectPrimaryOncologyDiagnosis } from "~/lib/services/patient-diagnosis.server";

import {
  adminGrantAccess,
  changeAdminGrant,
  createCaregiverGrant,
  removeAdminGrant,
} from "./caregiver-lifecycle.server";

const logger = createLogger("admin-patients");

export type AdminPatientErrorCode =
  | "email-already-exists"
  | "email-already-in-use"
  | "patient-delete-failed"
  | "patient-load-failed"
  | "patient-not-found"
  | "support-connection-already-exists"
  | "support-connection-load-failed"
  | "support-connection-not-found"
  | "support-email-not-caregiver"
  | "support-email-required"
  | "support-member-create-failed";

const ADMIN_PATIENT_ERROR_STATUS: Record<AdminPatientErrorCode, number> = {
  "email-already-exists": 409,
  "email-already-in-use": 409,
  "patient-delete-failed": 500,
  "patient-load-failed": 500,
  "patient-not-found": 404,
  "support-connection-already-exists": 409,
  "support-connection-load-failed": 500,
  "support-connection-not-found": 404,
  "support-email-not-caregiver": 400,
  "support-email-required": 400,
  "support-member-create-failed": 500,
};

export function isAdminPatientErrorCode(
  value: string,
): value is AdminPatientErrorCode {
  return value in ADMIN_PATIENT_ERROR_STATUS;
}

export function getAdminPatientErrorStatus(code: AdminPatientErrorCode) {
  return ADMIN_PATIENT_ERROR_STATUS[code];
}

export type AdminPatientProfile = {
  preferredName: string | null;
  preferredLanguage: string | null;
  dateOfBirth: string | null;
  primaryDiagnosis: string | null;
  diagnosisStage: string | null;
  careFacility: string | null;
  oncologyLead: string | null;
};

export type SupportTeamStats = {
  active: number;
  pending: number;
};

export type AdminPatientSummary = {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  profile: AdminPatientProfile;
  supportTeam: SupportTeamStats;
};

export type AdminSupportConnection = {
  grantRevision: number;
  requestedAccessLevel: CaregiverAccessLevel;
  id: string;
  caregiverId: string;
  caregiverName: string | null;
  caregiverEmail: string | null;
  status: CaregiverRelationshipStatus;
  accessLevel: CaregiverAccessLevel;
  relationship: string | null;
  invitedAt: Date | null;
  acceptedAt: Date | null;
  revokedAt: Date | null;
};

export type AdminPatientDetail = AdminPatientSummary & {
  supportTeamConnections: AdminSupportConnection[];
};

export type CreateAdminPatientInput = {
  name: string;
  email: string;
  preferredName?: string | null;
  preferredLanguage?: string | null;
  dateOfBirth?: string | null;
  primaryDiagnosis?: string | null;
  diagnosisStage?: string | null;
  careFacility?: string | null;
  oncologyLead?: string | null;
};

export type UpdateAdminPatientInput = {
  patientId: string;
  name?: string;
  email?: string;
  preferredName?: string | null;
  preferredLanguage?: string | null;
  dateOfBirth?: string | null;
  primaryDiagnosis?: string | null;
  diagnosisStage?: string | null;
  careFacility?: string | null;
  oncologyLead?: string | null;
};

export type CreateSupportConnectionInput = {
  patientId: string;
  caregiverEmail: string;
  accessLevel: CaregiverAccessLevel;
  relationship?: string | null;
  status?: CaregiverRelationshipStatus;
  actorId: string;
};

export type UpdateSupportConnectionInput = {
  grantRevision: number;
  patientId: string;
  relationshipId: string;
  accessLevel?: CaregiverAccessLevel;
  status?: CaregiverRelationshipStatus;
  relationship?: string | null;
};

export type RemoveSupportConnectionInput = {
  patientId: string;
  relationshipId: string;
};

type PatientRow = {
  id: string;
  name: string;
  email: string;
  emailVerified: number | boolean;
  role: string;
  createdAt: Date;
  updatedAt: Date;
  preferredName: string | null;
  preferredLanguage: string | null;
  dateOfBirth: string | null;
  primaryDiagnosis: string | null;
  diagnosisStage: string | null;
  careFacility: string | null;
  oncologyLead: string | null;
};

export async function listAdminPatients(): Promise<AdminPatientSummary[]> {
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      preferredName: patientProfiles.preferredName,
      preferredLanguage: user.preferredLanguage,
      dateOfBirth: patientProfiles.dateOfBirth,
      primaryDiagnosis: patientProfiles.primaryDiagnosis,
      diagnosisStage: patientProfiles.diagnosisStage,
      careFacility: patientProfiles.careFacility,
      oncologyLead: patientProfiles.oncologyLead,
    })
    .from(user)
    .leftJoin(patientProfiles, eq(patientProfiles.patientId, user.id))
    .where(eq(user.role, "patient"))
    .orderBy(desc(user.createdAt));

  const patientIds = rows.map((row) => row.id);
  const [counts, diagnoses] = await Promise.all([
    fetchSupportCounts(patientIds),
    fetchLatestDiagnoses(patientIds),
  ]);

  return rows.map((row) => mapPatientRowToSummary(row, counts, diagnoses));
}

export async function getAdminPatient(
  patientId: string,
): Promise<AdminPatientDetail | null> {
  const row = await fetchPatientRow(patientId);
  if (!row) {
    return null;
  }

  const [counts, diagnoses, connections] = await Promise.all([
    fetchSupportCounts([patientId]),
    fetchLatestDiagnoses([patientId]),
    listSupportConnections(patientId),
  ]);
  const summary = mapPatientRowToSummary(row, counts, diagnoses);

  return {
    ...summary,
    supportTeamConnections: connections,
  };
}

export async function createAdminPatient(
  input: CreateAdminPatientInput,
): Promise<AdminPatientDetail> {
  const email = normalizeEmail(input.email);
  const existing = await db.query.user.findFirst({
    where: eq(user.email, email),
  });
  if (existing) {
    throw new Error("email-already-exists");
  }

  const now = new Date();
  const patientId = crypto.randomUUID();

  await db.insert(user).values({
    id: patientId,
    name: input.name.trim(),
    email,
    emailVerified: false,
    role: "patient",
    image: null,
    preferredLanguage: normalizeNullable(input.preferredLanguage),
    banned: false,
    banReason: null,
    banExpires: null,
    createdAt: now,
    updatedAt: now,
  });

  await db.insert(patientProfiles).values({
    patientId,
    preferredName: normalizeNullable(input.preferredName),
    preferredLanguage: normalizeNullable(input.preferredLanguage),
    dateOfBirth: normalizeNullable(input.dateOfBirth),
    primaryDiagnosis: normalizeNullable(input.primaryDiagnosis),
    diagnosisStage: normalizeNullable(input.diagnosisStage),
    careFacility: normalizeNullable(input.careFacility),
    oncologyLead: normalizeNullable(input.oncologyLead),
    metadata: null,
    createdAt: now,
    updatedAt: now,
  });

  const detail = await getAdminPatient(patientId);
  if (!detail) {
    throw new Error("patient-load-failed");
  }
  return detail;
}

export async function updateAdminPatient(
  input: UpdateAdminPatientInput,
): Promise<AdminPatientDetail> {
  const row = await fetchPatientRow(input.patientId);
  if (!row) {
    throw new Error("patient-not-found");
  }

  const now = new Date();
  const userUpdates: Partial<typeof user.$inferInsert> = {};

  if (input.name?.trim() && input.name.trim() !== row.name) {
    userUpdates.name = input.name.trim();
  }

  // Administrative editing does not establish mailbox control.
  if (
    input.email &&
    normalizeEmail(input.email) !== normalizeEmail(row.email)
  ) {
    throw new Error("email-change-requires-verification");
  }

  if (input.preferredLanguage !== undefined) {
    userUpdates.preferredLanguage = resolveOptionalField(
      input.preferredLanguage,
    );
  }

  if (Object.keys(userUpdates).length > 0) {
    await db
      .update(user)
      .set({
        ...userUpdates,
        updatedAt: now,
      })
      .where(eq(user.id, input.patientId));
  }

  const profileUpdates: Partial<typeof patientProfiles.$inferInsert> = {
    preferredName: resolveOptionalField(input.preferredName),
    preferredLanguage: resolveOptionalField(input.preferredLanguage),
    dateOfBirth: resolveOptionalField(input.dateOfBirth),
    primaryDiagnosis: resolveOptionalField(input.primaryDiagnosis),
    diagnosisStage: resolveOptionalField(input.diagnosisStage),
    careFacility: resolveOptionalField(input.careFacility),
    oncologyLead: resolveOptionalField(input.oncologyLead),
  };

  const sanitizedProfileUpdates = pruneUndefined(profileUpdates);
  const hasProfileUpdate = Object.keys(sanitizedProfileUpdates).length > 0;
  const shouldRefreshSnapshot =
    hasProfileUpdate || userUpdates.preferredLanguage !== undefined;

  if (hasProfileUpdate) {
    const existingProfile = await db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, input.patientId),
    });

    if (existingProfile) {
      await db
        .update(patientProfiles)
        .set({
          ...sanitizedProfileUpdates,
          updatedAt: now,
        })
        .where(eq(patientProfiles.patientId, input.patientId));
    } else {
      await db.insert(patientProfiles).values({
        patientId: input.patientId,
        preferredName: null,
        preferredLanguage: null,
        dateOfBirth: null,
        primaryDiagnosis: null,
        diagnosisStage: null,
        careFacility: null,
        oncologyLead: null,
        metadata: null,
        createdAt: now,
        updatedAt: now,
        ...sanitizedProfileUpdates,
      });
    }
  }

  if (shouldRefreshSnapshot) {
    try {
      await updatePatientContextSnapshot(db, input.patientId);
    } catch (error) {
      logger.warn(
        "Failed to refresh patient context snapshot after admin patient update",
        {
          patientId: input.patientId,
          error: error instanceof Error ? error.message : String(error),
        },
      );
    }
  }

  const detail = await getAdminPatient(input.patientId);
  if (!detail) {
    throw new Error("patient-load-failed");
  }
  return detail;
}

export async function deleteAdminPatient(
  patientId: string,
  env: Env,
): Promise<void> {
  const row = await fetchPatientRow(patientId);
  if (!row) {
    throw new Error("patient-not-found");
  }

  try {
    // Keep the source rows and erasure manifest atomic, including FK rejection.
    await retryDbOperation(() => db.delete(user).where(eq(user.id, patientId)));
    try {
      await deleteAccountR2Artifacts({ accountId: patientId, env });
    } catch (error) {
      logger.error("Account artifact cleanup deferred", {
        error: getFullErrorDetails(error),
      });
    }
  } catch (error) {
    const details = getFullErrorDetails(error);
    if (
      /research_settlement_required|checkout_settlement_required/u.test(details)
    )
      throw new Error("patient-delete-requires-retention-review");
    logger.error("Admin patient deletion failed", {
      patientId,
      error: getFullErrorDetails(error),
    });
    throw new Error("patient-delete-failed");
  }
}

export async function addSupportConnection(
  input: CreateSupportConnectionInput,
): Promise<AdminSupportConnection> {
  const patient = await fetchPatientRow(input.patientId);
  if (!patient) {
    throw new Error("patient-not-found");
  }

  const caregiverEmail = normalizeEmail(input.caregiverEmail);
  if (!caregiverEmail) {
    throw new Error("support-email-required");
  }

  let caregiver = await db.query.user.findFirst({
    where: eq(user.email, caregiverEmail),
  });

  if (caregiver && !isCaregiverRole(caregiver.role)) {
    throw new Error("support-email-not-caregiver");
  }

  if (!caregiver) {
    const caregiverId = crypto.randomUUID();
    const now = new Date();
    await db.insert(user).values({
      id: caregiverId,
      name: deriveNameFromEmail(caregiverEmail),
      email: caregiverEmail,
      emailVerified: false,
      role: "caregiver_support",
      banned: false,
      banReason: null,
      banExpires: null,
      image: null,
      createdAt: now,
      updatedAt: now,
    });

    caregiver = await db.query.user.findFirst({
      where: eq(user.id, caregiverId),
    });

    if (!caregiver) {
      throw new Error("support-member-create-failed");
    }
  }

  const relationshipId = await createCaregiverGrant({
    patientId: input.patientId,
    caregiverId: caregiver.id,
    invitedBy: input.actorId,
    relationship: normalizeNullable(input.relationship),
    status: input.status,
    accessLevel: input.accessLevel,
    duplicateError: "support-connection-already-exists",
  });

  const connection = await listSupportConnections(input.patientId);
  const latest = connection.find((item) => item.id === relationshipId);
  if (!latest) {
    throw new Error("support-connection-load-failed");
  }
  return latest;
}

export async function updateSupportConnection(
  input: UpdateSupportConnectionInput,
): Promise<AdminSupportConnection> {
  const relationship = await db.query.patientCaregivers.findFirst({
    where: eq(patientCaregivers.id, input.relationshipId),
  });

  if (!relationship || relationship.patientId !== input.patientId) {
    throw new Error("support-connection-not-found");
  }

  await changeAdminGrant(relationship, input, "support-connection-not-found");

  const connection = await listSupportConnections(input.patientId);
  const updated = connection.find((item) => item.id === input.relationshipId);
  if (!updated) {
    throw new Error("support-connection-load-failed");
  }
  return updated;
}

export async function removeSupportConnection(
  input: RemoveSupportConnectionInput,
): Promise<void> {
  const relationship = await db.query.patientCaregivers.findFirst({
    where: eq(patientCaregivers.id, input.relationshipId),
  });

  if (!relationship || relationship.patientId !== input.patientId) {
    throw new Error("support-connection-not-found");
  }

  await removeAdminGrant(relationship, "support-connection-not-found");
}

async function fetchPatientRow(patientId: string): Promise<PatientRow | null> {
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      preferredName: patientProfiles.preferredName,
      preferredLanguage: user.preferredLanguage,
      dateOfBirth: patientProfiles.dateOfBirth,
      primaryDiagnosis: patientProfiles.primaryDiagnosis,
      diagnosisStage: patientProfiles.diagnosisStage,
      careFacility: patientProfiles.careFacility,
      oncologyLead: patientProfiles.oncologyLead,
    })
    .from(user)
    .leftJoin(patientProfiles, eq(patientProfiles.patientId, user.id))
    .where(and(eq(user.id, patientId), eq(user.role, "patient")))
    .limit(1);

  return rows.at(0) ?? null;
}

async function fetchSupportCounts(patientIds: string[]) {
  if (patientIds.length === 0) {
    return new Map<string, SupportTeamStats>();
  }

  const rows = await db
    .select({
      patientId: patientCaregivers.patientId,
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
    .where(
      sql`${patientCaregivers.patientId} IN (SELECT value FROM json_each(${JSON.stringify([...new Set(patientIds)])}))`,
    )
    .groupBy(patientCaregivers.patientId);

  return rows.reduce<Map<string, SupportTeamStats>>((map, row) => {
    map.set(row.patientId, {
      active: Number(row.activeCount ?? 0),
      pending: Number(row.pendingCount ?? 0),
    });
    return map;
  }, new Map());
}

async function listSupportConnections(
  patientId: string,
): Promise<AdminSupportConnection[]> {
  const rows = await db
    .select({
      id: patientCaregivers.id,
      caregiverId: patientCaregivers.caregiverId,
      caregiverName: user.name,
      caregiverEmail: user.email,
      status: patientCaregivers.status,
      role: patientCaregivers.role,
      grantRevision: patientCaregivers.grantRevision,
      manageConfirmedAt: patientCaregivers.manageConfirmedAt,
      manageConfirmedBy: patientCaregivers.manageConfirmedBy,
      patientId: patientCaregivers.patientId,
      relationship: patientCaregivers.relationship,
      invitedAt: patientCaregivers.invitedAt,
      acceptedAt: patientCaregivers.acceptedAt,
      revokedAt: patientCaregivers.revokedAt,
    })
    .from(patientCaregivers)
    .innerJoin(user, eq(patientCaregivers.caregiverId, user.id))
    .where(
      and(
        eq(patientCaregivers.patientId, patientId),
        isNull(patientCaregivers.deletedAt),
      ),
    )
    .orderBy(desc(patientCaregivers.createdAt));

  return rows.map((row) => ({
    id: row.id,
    caregiverId: row.caregiverId,
    caregiverName: row.caregiverName,
    caregiverEmail: row.caregiverEmail,
    status: row.status as CaregiverRelationshipStatus,
    ...adminGrantAccess(row),
    relationship: row.relationship,
    invitedAt: row.invitedAt ?? null,
    acceptedAt: row.acceptedAt ?? null,
    revokedAt: row.revokedAt ?? null,
  }));
}

function mapPatientRowToSummary(
  row: PatientRow,
  counts: Map<string, SupportTeamStats>,
  diagnoses: Map<string, string>,
): AdminPatientSummary {
  const derivedDiagnosis = diagnoses.get(row.id) ?? null;
  const primaryDiagnosis = row.primaryDiagnosis ?? derivedDiagnosis ?? null;
  const diagnosisStage =
    row.diagnosisStage ??
    (primaryDiagnosis ? extractDiagnosisStage(primaryDiagnosis) : null) ??
    null;

  return {
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: Boolean(row.emailVerified),
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    profile: {
      preferredName: row.preferredName ?? null,
      preferredLanguage: row.preferredLanguage ?? null,
      dateOfBirth: row.dateOfBirth ?? null,
      primaryDiagnosis,
      diagnosisStage,
      careFacility: row.careFacility ?? null,
      oncologyLead: row.oncologyLead ?? null,
    },
    supportTeam: counts.get(row.id) ?? { active: 0, pending: 0 },
  };
}

function normalizeEmail(value: string) {
  return value.trim().toLowerCase();
}

function normalizeNullable(value: string | null | undefined) {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function resolveOptionalField(value?: string | null) {
  if (value === undefined) {
    return undefined;
  }
  return normalizeNullable(value);
}

function pruneUndefined<T extends Record<string, unknown>>(
  input: T,
): Partial<T> {
  return Object.entries(input).reduce<Partial<T>>((acc, [key, value]) => {
    if (value !== undefined) {
      acc[key as keyof T] = value as T[keyof T];
    }
    return acc;
  }, {});
}

async function fetchLatestDiagnoses(patientIds: string[]) {
  if (patientIds.length === 0) {
    return new Map<string, string>();
  }

  const uniquePatientIds = Array.from(new Set(patientIds));

  const rows = await db
    .select({
      patientId: documentEntities.patientId,
      value: documentEntities.value,
      createdAt: documentEntities.createdAt,
    })
    .from(documentEntities)
    .where(
      and(
        sql`${documentEntities.patientId} IN (SELECT value FROM json_each(${JSON.stringify(uniquePatientIds)}))`,
        eq(documentEntities.entityType, "diagnosis"),
      ),
    )
    .orderBy(desc(documentEntities.createdAt));

  const groupedValues = rows.reduce<Map<string, string[]>>((map, row) => {
    const value = row.value.trim();
    if (!value) {
      return map;
    }
    const existingValues = map.get(row.patientId);
    if (existingValues) {
      existingValues.push(value);
      return map;
    }
    map.set(row.patientId, [value]);
    return map;
  }, new Map());

  return Array.from(groupedValues.entries()).reduce<Map<string, string>>(
    (map, [patientId, values]) => {
      const diagnosis = selectPrimaryOncologyDiagnosis(values);
      if (!diagnosis) {
        return map;
      }
      map.set(patientId, diagnosis);
      return map;
    },
    new Map(),
  );
}

function extractDiagnosisStage(value: string) {
  const normalized = value.trim();
  if (!normalized) return null;

  const match = normalized.match(
    /\b(?:stage|stg\.?)\s*([0-4]|iv|iii|ii|i)\s*([a-c])?\b/i,
  );
  if (!match) return null;

  const rawStage = (match[1] ?? "").toUpperCase();
  const suffix = (match[2] ?? "").toUpperCase();
  const stage = rawStage.match(/^[0-4]$/)
    ? mapStageNumberToRoman(rawStage)
    : rawStage;

  if (!stage) return null;
  return `${stage}${suffix}`.slice(0, 190);
}

function mapStageNumberToRoman(value: string) {
  switch (value) {
    case "0":
      return "0";
    case "1":
      return "I";
    case "2":
      return "II";
    case "3":
      return "III";
    case "4":
      return "IV";
    default:
      return "";
  }
}

function deriveNameFromEmail(email: string) {
  const [localPart] = email.split("@");
  const raw = localPart?.trim() ? localPart : email;
  const derived = raw
    .split(/[._-]/)
    .filter(Boolean)
    .map(
      (chunk) => chunk.charAt(0).toUpperCase() + chunk.slice(1).toLowerCase(),
    )
    .join(" ")
    .slice(0, 80);

  return derived || email.slice(0, 80);
}
