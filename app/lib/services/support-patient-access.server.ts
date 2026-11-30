import type { Env } from "@workers/shared/bindings";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import {
  hasCaregiverManagePermission,
  isCaregiverRole,
  mapCaregiverAccessLevelToRole,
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
    caregiverAccess: {
      id: string;
      accessLevel: CaregiverAccessLevel;
      status: CaregiverRelationshipStatus;
      confirmationState: "not-required" | "pending" | "confirmed";
      acceptedAt: string | null;
      invitedAt: string | null;
      revokedAt: string | null;
    } | null;
    canRequestElevation: boolean;
  };
  caregivers: CaregiverSummary[];
  auditEntries: AuditEntrySummary[];
};

export async function getSupportPatientAccessSummary({
  patientId,
  viewerId,
  viewerRole,
}: {
  patientId: string;
  viewerId: string;
  viewerRole: UserRole;
}): Promise<SupportPatientAccessSummary> {
  const [viewerRelationship, caregivers, auditEntries] = await Promise.all([
    isCaregiverRole(viewerRole)
      ? db.query.patientCaregivers.findFirst({
          where: and(
            eq(patientCaregivers.patientId, patientId),
            eq(patientCaregivers.caregiverId, viewerId),
            isNull(patientCaregivers.deletedAt),
          ),
        })
      : Promise.resolve(null),
    fetchCaregivers(patientId),
    fetchAuditEntries(patientId),
  ]);

  return {
    viewer: {
      role: viewerRole,
      caregiverAccess: viewerRelationship
        ? {
            id: viewerRelationship.id,
            accessLevel: resolveCaregiverAccessLevel({
              role:
                viewerRelationship.role === "manage" &&
                viewerRelationship.manageConfirmedAt &&
                viewerRelationship.manageConfirmedBy === patientId
                  ? "manage"
                  : "view",
              accessLevel: "view",
            }) as CaregiverAccessLevel,
            confirmationState:
              viewerRelationship.role === "manage"
                ? viewerRelationship.manageConfirmedAt &&
                  viewerRelationship.manageConfirmedBy === patientId
                  ? "confirmed"
                  : "pending"
                : "not-required",
            status: viewerRelationship.status as CaregiverRelationshipStatus,
            acceptedAt: iso(viewerRelationship.acceptedAt),
            invitedAt: iso(viewerRelationship.invitedAt),
            revokedAt: iso(viewerRelationship.revokedAt),
          }
        : null,
      canRequestElevation:
        Boolean(viewerRelationship) &&
        viewerRelationship?.status === "accepted" &&
        !hasCaregiverManagePermission({
          role: viewerRelationship?.role,
          accessLevel: viewerRelationship?.accessLevel,
        }),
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

export async function canManageSupportPatient({
  patientId,
  userId,
  userRole,
}: {
  patientId: string;
  userId: string;
  userRole: UserRole;
}): Promise<boolean> {
  if (userRole === "admin") {
    return true;
  }
  if (!isCaregiverRole(userRole)) {
    return false;
  }

  const relationship = await db.query.patientCaregivers.findFirst({
    where: and(
      eq(patientCaregivers.patientId, patientId),
      eq(patientCaregivers.caregiverId, userId),
      eq(patientCaregivers.status, "accepted"),
      isNull(patientCaregivers.deletedAt),
    ),
  });

  return hasCaregiverManagePermission({
    role:
      relationship?.role === "manage" &&
      relationship.manageConfirmedAt &&
      relationship.manageConfirmedBy === patientId
        ? "manage"
        : "view",
    accessLevel: "view",
  });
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

function parseMetadata(value: string | null) {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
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
  patientId,
}: {
  env?: Env | null;
  caregiverId: string;
  decision: "approved" | "denied";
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

export async function approveSupportManageAccess({
  patientId,
  relationshipId,
  actorId,
  env,
}: {
  patientId: string;
  relationshipId: string;
  actorId: string;
  env?: Env | null;
}) {
  const context = await assertPendingManageAccessRequest({
    patientId,
    relationshipId,
  });

  const previousAccessLevel = hasConfirmedManage(context.relationship)
    ? "edit"
    : "view";

  await db
    .update(patientCaregivers)
    .set({
      accessLevel: "edit",
      role: mapCaregiverAccessLevelToRole("edit"),
      manageConfirmedAt: new Date(),
      manageConfirmedBy: actorId,
      updatedAt: new Date(),
    })
    .where(eq(patientCaregivers.id, relationshipId));

  await logManageAccessDecision({
    patientId,
    actorId,
    relationshipId,
    decision: "approve_manage_access",
    request: context.request,
    previousLevel: previousAccessLevel,
  });

  await notifyCaregiverManageAccessDecision({
    env,
    caregiverId: context.relationship.caregiverId,
    decision: "approved",
    patientId,
  });
}

export async function denySupportManageAccess({
  patientId,
  relationshipId,
  actorId,
  env,
}: {
  patientId: string;
  relationshipId: string;
  actorId: string;
  env?: Env | null;
}) {
  const context = await assertPendingManageAccessRequest({
    patientId,
    relationshipId,
  });

  await logManageAccessDecision({
    patientId,
    actorId,
    relationshipId,
    decision: "deny_manage_access",
    request: context.request,
    previousLevel: hasConfirmedManage(context.relationship) ? "edit" : "view",
  });

  await notifyCaregiverManageAccessDecision({
    env,
    caregiverId: context.relationship.caregiverId,
    decision: "denied",
    patientId,
  });
}

export async function getManageAccessRequests(
  patientId: string,
): Promise<ManageAccessRequest[]> {
  const [requests, decisions] = await Promise.all([
    db
      .select({
        id: supportAuditEntries.id,
        relationshipId: supportAuditEntries.resourceId,
        caregiverId: supportAuditEntries.actorId,
        caregiverName: users.name,
        caregiverEmail: users.email,
        requestedAt: supportAuditEntries.createdAt,
        metadata: supportAuditEntries.metadata,
        role: patientCaregivers.role,
        accessLevel: patientCaregivers.accessLevel,
        manageConfirmedAt: patientCaregivers.manageConfirmedAt,
        manageConfirmedBy: patientCaregivers.manageConfirmedBy,
      })
      .from(supportAuditEntries)
      .leftJoin(
        patientCaregivers,
        eq(supportAuditEntries.resourceId, patientCaregivers.id),
      )
      .leftJoin(users, eq(supportAuditEntries.actorId, users.id))
      .where(
        and(
          eq(supportAuditEntries.patientId, patientId),
          inArray(supportAuditEntries.action, [
            "request_manage_access",
            "manage_reconfirmation_required",
          ]),
          isNull(patientCaregivers.deletedAt),
        ),
      )
      .orderBy(desc(supportAuditEntries.createdAt)),
    db
      .select({
        resourceId: supportAuditEntries.resourceId,
        action: supportAuditEntries.action,
        createdAt: supportAuditEntries.createdAt,
      })
      .from(supportAuditEntries)
      .where(
        and(
          eq(supportAuditEntries.patientId, patientId),
          inArray(supportAuditEntries.action, [
            "approve_manage_access",
            "deny_manage_access",
          ]),
        ),
      ),
  ]);

  const decisionsByRelationship = new Map<
    string,
    Array<{ action: string; createdAt: Date | null }>
  >();
  for (const decision of decisions) {
    if (!decision.resourceId) continue;
    const bucket = decisionsByRelationship.get(decision.resourceId) ?? [];
    bucket.push({
      action: decision.action,
      createdAt: decision.createdAt,
    });
    decisionsByRelationship.set(decision.resourceId, bucket);
  }

  return requests
    .filter(
      (
        request,
      ): request is (typeof requests)[number] & {
        relationshipId: string;
      } =>
        typeof request.relationshipId === "string" &&
        request.relationshipId.length > 0,
    )
    .map((request) => {
      const relationshipId = request.relationshipId;
      const requestDate =
        request.requestedAt instanceof Date
          ? request.requestedAt
          : request.requestedAt
            ? new Date(request.requestedAt)
            : null;
      let status: ManageAccessRequest["status"] = "pending";
      const relationshipDecisions =
        decisionsByRelationship.get(relationshipId) ?? [];
      const resolvedDecision = relationshipDecisions.find((decision) => {
        if (!decision.createdAt || !requestDate) return false;
        return decision.createdAt.getTime() > requestDate.getTime();
      });
      if (resolvedDecision) {
        status =
          resolvedDecision.action === "approve_manage_access"
            ? "granted"
            : "denied";
      } else if (
        resolveCaregiverAccessLevel({
          role:
            request.role === "manage" &&
            request.manageConfirmedAt &&
            request.manageConfirmedBy === patientId
              ? "manage"
              : "view",
          accessLevel: "view",
        }) === "edit"
      ) {
        status = "granted";
      }
      return {
        id: request.id,
        relationshipId,
        caregiverId: request.caregiverId ?? null,
        caregiverName: request.caregiverName ?? null,
        caregiverEmail: request.caregiverEmail ?? null,
        requestedAt: iso(request.requestedAt) ?? new Date().toISOString(),
        status,
      };
    });
}

async function assertPendingManageAccessRequest({
  patientId,
  relationshipId,
}: {
  patientId: string;
  relationshipId: string;
}) {
  const relationship = await db.query.patientCaregivers.findFirst({
    where: eq(patientCaregivers.id, relationshipId),
  });

  if (!relationship || relationship.patientId !== patientId) {
    throw new Error("relationship-not-found");
  }

  if (relationship.status !== "accepted") {
    throw new Error("caregiver-not-active");
  }

  const latestRequest = await db.query.supportAuditEntries.findFirst({
    where: and(
      eq(supportAuditEntries.patientId, patientId),
      eq(supportAuditEntries.resourceId, relationshipId),
      inArray(supportAuditEntries.action, [
        "request_manage_access",
        "manage_reconfirmation_required",
      ]),
    ),
    orderBy: desc(supportAuditEntries.createdAt),
  });

  if (!latestRequest) {
    throw new Error("manage-access-request-not-found");
  }

  const latestDecision = await db.query.supportAuditEntries.findFirst({
    where: and(
      eq(supportAuditEntries.patientId, patientId),
      eq(supportAuditEntries.resourceId, relationshipId),
      inArray(supportAuditEntries.action, [
        "approve_manage_access",
        "deny_manage_access",
      ]),
    ),
    orderBy: desc(supportAuditEntries.createdAt),
  });

  if (
    latestDecision?.createdAt &&
    latestRequest.createdAt &&
    latestDecision.createdAt > latestRequest.createdAt
  ) {
    throw new Error("manage-access-request-resolved");
  }

  return { relationship, request: latestRequest };
}

async function logManageAccessDecision({
  patientId,
  actorId,
  relationshipId,
  decision,
  request,
  previousLevel,
}: {
  patientId: string;
  actorId: string;
  relationshipId: string;
  decision: "approve_manage_access" | "deny_manage_access";
  request: typeof supportAuditEntries.$inferSelect;
  previousLevel: string | null;
}) {
  await db.insert(supportAuditEntries).values({
    id: crypto.randomUUID(),
    actorId,
    patientId,
    resourceType: "caregiver_access",
    resourceId: relationshipId,
    action: decision,
    metadata: JSON.stringify({
      decision,
      requestedLevel: request.metadata
        ? (parseMetadata(request.metadata)?.requestedLevel ?? "manage")
        : "manage",
      previousLevel,
    }),
    createdAt: new Date(),
  });
}
