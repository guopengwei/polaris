import type { Env } from "@workers/shared/bindings";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import {
  resolveCaregiverAccessLevel,
  type UserRole,
} from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import {
  patientCaregivers,
  supportAuditEntries,
  user as users,
} from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";
import { patientRoutes, supportRoutes } from "~/lib/routes";
import type {
  CaregiverAccessLevel,
  CaregiverRelationshipStatus,
} from "~/lib/services/caregiver-access.server";
import { createEmailService } from "~/lib/services/email-notifications.server";

import type { PatientWorkspaceAccess } from "./patient-workspace-access.server";

const logger = /* @__PURE__ */ createLogger("support-patient-access");

type CaregiverSummary = {
  id: string;
  caregiverId: string;
  name: string | null;
  email: string | null;
  accessLevel: CaregiverAccessLevel;
  status: CaregiverRelationshipStatus;
  invitedAt: string | null;
  acceptedAt: string | null;
  revokedAt: string | null;
};

type AuditEntrySummary = {
  id: string;
  action: string;
  resourceType: string;
  resourceId: string | null;
  createdAt: string;
  actorName: string | null;
  actorRole: UserRole | null;
};

function hasConfirmedManage(
  relationship: Pick<
    typeof patientCaregivers.$inferSelect,
    "patientId" | "role" | "manageConfirmedAt" | "manageConfirmedBy"
  >,
) {
  return (
    relationship.role === "manage" &&
    relationship.manageConfirmedAt !== null &&
    relationship.manageConfirmedBy === relationship.patientId
  );
}

export type ManageAccessRequest = {
  id: string;
  relationshipId: string;
  caregiverId: string | null;
  caregiverName: string | null;
  caregiverEmail: string | null;
  requestedAt: string;
  status: "pending" | "granted" | "denied";
};

export type SupportPatientAccessSummary = {
  viewer: {
    role: UserRole;
    effectiveAccess: PatientWorkspaceAccess["effectiveAccess"];
    capabilities: PatientWorkspaceAccess["capabilities"];
    caregiverAccess: {
      id: string;
      accessLevel: CaregiverAccessLevel;
      status: CaregiverRelationshipStatus;
      grantedRole: "view" | "manage";
      confirmationState: "not-required" | "pending" | "confirmed";
      acceptedAt: string | null;
      invitedAt: string | null;
      revokedAt: string | null;
    } | null;
  };
  caregivers: CaregiverSummary[];
  auditEntries: AuditEntrySummary[];
};

export async function getSupportPatientAccessSummary(
  access: PatientWorkspaceAccess,
): Promise<SupportPatientAccessSummary> {
  const [caregivers, auditEntries] = await Promise.all([
    fetchCaregivers(access.patientId),
    fetchAuditEntries(access.patientId),
  ]);
  const relationship = access.relationship;
  const history = caregivers.find((entry) => entry.id === relationship?.id);
  return {
    viewer: {
      role: access.actor.role,
      effectiveAccess: access.effectiveAccess,
      capabilities: access.capabilities,
      caregiverAccess: relationship
        ? {
            id: relationship.id,
            grantedRole: relationship.role,
            accessLevel: access.effectiveAccess === "manage" ? "edit" : "view",
            confirmationState: access.confirmationState,
            status: relationship.status,
            acceptedAt: iso(history?.acceptedAt),
            invitedAt: iso(history?.invitedAt),
            revokedAt: iso(history?.revokedAt),
          }
        : null,
    },
    caregivers: caregivers.map((caregiver) => ({
      ...caregiver,
      invitedAt: iso(caregiver.invitedAt),
      acceptedAt: iso(caregiver.acceptedAt),
      revokedAt: iso(caregiver.revokedAt),
    })),
    auditEntries: auditEntries.map((entry) => ({
      ...entry,
      createdAt: iso(entry.createdAt) ?? new Date().toISOString(),
    })),
  };
}

async function fetchCaregivers(patientId: string): Promise<
  Array<{
    id: string;
    caregiverId: string;
    name: string | null;
    email: string | null;
    accessLevel: CaregiverAccessLevel;
    status: CaregiverRelationshipStatus;
    invitedAt: Date | null;
    acceptedAt: Date | null;
    revokedAt: Date | null;
  }>
> {
  const rows = await db
    .select({
      id: patientCaregivers.id,
      caregiverId: patientCaregivers.caregiverId,
      name: users.name,
      email: users.email,
      role: patientCaregivers.role,
      accessLevel: patientCaregivers.accessLevel,
      manageConfirmedAt: patientCaregivers.manageConfirmedAt,
      manageConfirmedBy: patientCaregivers.manageConfirmedBy,
      status: patientCaregivers.status,
      invitedAt: patientCaregivers.invitedAt,
      acceptedAt: patientCaregivers.acceptedAt,
      revokedAt: patientCaregivers.revokedAt,
    })
    .from(patientCaregivers)
    .innerJoin(users, eq(patientCaregivers.caregiverId, users.id))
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
    name: row.name,
    email: row.email,
    accessLevel: resolveCaregiverAccessLevel({
      role:
        row.role === "manage" &&
        row.manageConfirmedAt &&
        row.manageConfirmedBy === patientId
          ? "manage"
          : "view",
      accessLevel: "view",
    }) as CaregiverAccessLevel,
    status: row.status as CaregiverRelationshipStatus,
    invitedAt: row.invitedAt ?? null,
    acceptedAt: row.acceptedAt ?? null,
    revokedAt: row.revokedAt ?? null,
  }));
}

async function fetchAuditEntries(patientId: string): Promise<
  Array<{
    id: string;
    action: string;
    resourceType: string;
    resourceId: string | null;
    createdAt: Date | null;
    actorName: string | null;
    actorRole: UserRole | null;
  }>
> {
  const rows = await db
    .select({
      id: supportAuditEntries.id,
      action: supportAuditEntries.action,
      resourceType: supportAuditEntries.resourceType,
      resourceId: supportAuditEntries.resourceId,
      createdAt: supportAuditEntries.createdAt,
      actorName: users.name,
      actorRole: users.role,
    })
    .from(supportAuditEntries)
    .leftJoin(users, eq(supportAuditEntries.actorId, users.id))
    .where(eq(supportAuditEntries.patientId, patientId))
    .orderBy(desc(supportAuditEntries.createdAt))
    .limit(10);

  return rows.map((row) => ({
    id: row.id,
    action: row.action,
    resourceType: row.resourceType,
    resourceId: row.resourceId ?? null,
    createdAt: row.createdAt ?? null,
    actorName: row.actorName ?? null,
    actorRole: (row.actorRole as UserRole | null) ?? null,
  }));
}

function iso(value: Date | string | number | null | undefined) {
  if (!value) return null;
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (typeof value === "number") {
    return new Date(value).toISOString();
  }
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
  }
  return null;
}

async function notifyPatientManageAccessRequest({
  env,
  patientId,
  caregiverId,
  relationshipId,
}: {
  env?: Env | null;
  patientId: string;
  caregiverId: string;
  relationshipId: string;
}) {
  if (!env) return;
  const [patient, caregiver] = await Promise.all([
    db.query.user.findFirst({ where: eq(users.id, patientId) }),
    db.query.user.findFirst({ where: eq(users.id, caregiverId) }),
  ]);
  if (!patient?.email) return;

  const emailService = createEmailService(env);
  const baseUrl = env.APP_BASE_URL ?? "https://polaris.dpath.ai";
  const dashboardUrl = `${baseUrl}${patientRoutes.caregivers()}`;

  try {
    await emailService.sendTemplatedEmail(
      patient.email,
      "manage_access_request_patient",
      {
        patientId,
        patientName: patient.name ?? "there",
        caregiverName: caregiver?.name ?? "Caregiver",
        caregiverEmail: caregiver?.email ?? "caregiver",
        dashboardUrl,
        relationshipId,
      },
      { recipientUserId: patient.id },
    );
  } catch (error) {
    logger.error(
      "Failed to send manage access request notification",
      undefined,
      error,
    );
  }
}

async function notifyCaregiverManageAccessDecision({
  env,
  caregiverId,
  decision,
  decisionId,
  relationshipId,
  patientId,
}: {
  env?: Env | null;
  caregiverId: string;
  decision: "approved" | "denied";
  decisionId: string;
  relationshipId: string;
  patientId: string;
}) {
  if (!env) return;
  const [patient, caregiver] = await Promise.all([
    db.query.user.findFirst({ where: eq(users.id, patientId) }),
    db.query.user.findFirst({ where: eq(users.id, caregiverId) }),
  ]);
  if (!caregiver?.email) return;

  const emailService = createEmailService(env);
  const baseUrl = env.APP_BASE_URL ?? "https://polaris.dpath.ai";
  const dashboardUrl = `${baseUrl}${supportRoutes.queue()}`;
  const decisionLabel = decision === "approved" ? "approved" : "denied";

  try {
    await emailService.sendTemplatedEmail(
      caregiver.email,
      "manage_access_request_decision",
      {
        patientId,
        caregiverName: caregiver.name ?? "there",
        decision: decisionLabel,
        decisionId,
        relationshipId,
        patientName: patient?.name ?? "your patient",
        dashboardUrl,
      },
      { recipientUserId: caregiver.id },
    );
  } catch (error) {
    logger.error(
      "Failed to send manage access decision notification",
      undefined,
      error,
    );
  }
}

export async function requestSupportAccessElevation({
  patientId,
  caregiverId,
  env,
}: {
  patientId: string;
  caregiverId: string;
  env?: Env | null;
}) {
  const relationship = await db.query.patientCaregivers.findFirst({
    where: and(
      eq(patientCaregivers.patientId, patientId),
      eq(patientCaregivers.caregiverId, caregiverId),
      isNull(patientCaregivers.deletedAt),
      isNull(patientCaregivers.revokedAt),
    ),
  });

  if (!relationship) {
    throw new Error("relationship-not-found");
  }

  if (relationship.status !== "accepted") {
    throw new Error("caregiver-not-active");
  }

  const relationshipAccessLevel = hasConfirmedManage(relationship)
    ? "edit"
    : "view";

  if (relationshipAccessLevel === "edit") {
    throw new Error("already-has-manage-access");
  }

  await db.insert(supportAuditEntries).values({
    id: crypto.randomUUID(),
    actorId: caregiverId,
    patientId,
    resourceType: "caregiver_access",
    resourceId: relationship.id,
    action: "request_manage_access",
    metadata: JSON.stringify({
      requestedLevel: "manage",
      previousLevel: relationshipAccessLevel,
    }),
    createdAt: new Date(),
  });

  await notifyPatientManageAccessRequest({
    env,
    patientId,
    relationshipId: relationship.id,
    caregiverId,
  });
}

type ManageDecisionInput = {
  patientId: string;
  actorId: string;
  relationshipId: string;
  requestId: string;
  env?: Env | null;
};

export function approveSupportManageAccess(input: ManageDecisionInput) {
  return settleManageRequest(input, "approve_manage_access");
}

export function denySupportManageAccess(input: ManageDecisionInput) {
  return settleManageRequest(input, "deny_manage_access");
}

// Include decisions in the same ordering as requests: second-resolution timestamps
// alone cannot distinguish two decisions. Display and mutation share this predicate.
const pendingRequest = sql`
  r.resource_type='caregiver_access' AND r.resource_id=g.id AND r.patient_id=g.patient_id
  AND g.status='accepted' AND g.deleted_at IS NULL AND g.revoked_at IS NULL
  AND NOT (g.role='manage' AND g.manage_confirmed_at IS NOT NULL AND g.manage_confirmed_by IS g.patient_id)
  AND ((r.action='request_manage_access' AND r.actor_id=g.caregiver_id)
    OR (r.action='manage_reconfirmation_required' AND r.actor_id=g.patient_id AND g.role='manage'))
  AND NOT EXISTS (SELECT 1 FROM support_audit_entries newer
    WHERE newer.resource_type=r.resource_type AND newer.resource_id=r.resource_id
      AND newer.patient_id=r.patient_id AND newer.rowid>r.rowid
      AND newer.action IN ('request_manage_access','manage_reconfirmation_required','approve_manage_access','deny_manage_access'))`;

async function settleManageRequest(
  { patientId, actorId, relationshipId, requestId, env }: ManageDecisionInput,
  decision: "approve_manage_access" | "deny_manage_access",
) {
  if (actorId !== patientId) throw new Error("forbidden");
  const id = crypto.randomUUID();
  // The guarded event and grant projection are one SQLite statement (0102).
  const result = await db.get<{ metadata: string }>(sql`
    INSERT INTO support_audit_entries (id,actor_id,patient_id,resource_type,resource_id,action,metadata,created_at)
    SELECT ${id},${actorId},g.patient_id,'caregiver_access',g.id,${decision},
      json_object('decisionVersion',1,'decision',${decision},'requestId',r.id,
        'caregiverId',g.caregiver_id,'requestedLevel','manage','previousLevel','view'),unixepoch()
    FROM patient_caregivers g JOIN support_audit_entries r ON r.id=${requestId}
    WHERE g.id=${relationshipId} AND g.patient_id=${patientId} AND ${pendingRequest}
    RETURNING metadata`);
  if (!result) throw new Error("manage-access-request-resolved");
  await notifyCaregiverManageAccessDecision({
    env,
    patientId,
    decisionId: id,
    relationshipId,
    caregiverId: JSON.parse(result.metadata).caregiverId,
    decision: decision === "approve_manage_access" ? "approved" : "denied",
  }).catch(() => logger.warn("Manage access notification unavailable"));
}

export async function getManageAccessRequests(
  patientId: string,
): Promise<ManageAccessRequest[]> {
  const requests = await db.all<{
    id: string;
    relationshipId: string;
    caregiverId: string;
    caregiverName: string;
    caregiverEmail: string;
    createdAt: number;
  }>(sql`
    SELECT r.id,g.id AS relationshipId,g.caregiver_id AS caregiverId,
        u.name AS caregiverName,u.email AS caregiverEmail,r.created_at AS createdAt
    FROM support_audit_entries r JOIN patient_caregivers g ON g.id=r.resource_id
      JOIN user u ON u.id=g.caregiver_id
    WHERE r.patient_id=${patientId} AND ${pendingRequest}
    ORDER BY r.rowid DESC`);
  return requests.map(({ createdAt, ...request }) => ({
    ...request,
    status: "pending",
    requestedAt: new Date(createdAt * 1000).toISOString(),
  }));
}
