import { getRuntimeEnv } from "@workers/shared/bindings";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { and, eq, isNull, sql } from "drizzle-orm";

import {
  isAdminRole,
  isCaregiverRole,
  isPatientRole,
  type UserRole,
} from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { patientCaregivers, user as users } from "~/lib/database/schema";

export const PATIENT_WORKSPACE_CAPABILITIES = [
  "document.read",
  "document.write",
  "document.review",
  "review.resolve",
  "analysis.recover",
  "message.read",
  "message.write",
  "task.read",
  "task.write",
  "clinical-report.read",
  "analysis.standard.run",
  "analysis.advanced.run",
  "assistant.use",
  "professional-report.run",
  "research.read",
  "research.consent",
  "access.read",
  "access.manage",
] as const;

export type PatientWorkspaceCapability =
  (typeof PATIENT_WORKSPACE_CAPABILITIES)[number];

export type PatientWorkspaceAccess = {
  actor: {
    id: string;
    name: string | null;
    role: UserRole;
    mode: "patient" | "caregiver" | "proxy-owner" | "administrator";
    isProfessional: boolean;
  };
  patientId: string;
  effectiveAccess: "none" | "view" | "manage" | "owner" | "administrator";
  confirmationState: "not-required" | "pending" | "confirmed";
  capabilities: Record<PatientWorkspaceCapability, boolean>;
  relationship: {
    id: string;
    status: "pending" | "accepted" | "revoked";
    role: "view" | "manage";
    relationship: string | null;
    manageConfirmedAt: string | null;
    manageConfirmedBy: string | null;
  } | null;
  billingOwner: {
    userId: string;
    source: "patient" | "initiating-actor";
  };
};

const PROFESSIONAL_ROLES = new Set([
  "caregiver_family_doctor",
  "caregiver_oncologist",
]);

function capabilityRecord(
  enabled: readonly PatientWorkspaceCapability[],
): Record<PatientWorkspaceCapability, boolean> {
  const enabledSet = new Set(enabled);
  return Object.fromEntries(
    PATIENT_WORKSPACE_CAPABILITIES.map((capability) => [
      capability,
      enabledSet.has(capability),
    ]),
  ) as Record<PatientWorkspaceCapability, boolean>;
}

const PATIENT_CAPABILITIES = capabilityRecord([
  "document.read",
  "document.write",
  "document.review",
  "review.resolve",
  "analysis.recover",
  "message.read",
  "message.write",
  "task.read",
  "task.write",
  "clinical-report.read",
  "analysis.standard.run",
  "assistant.use",
  "research.read",
  "research.consent",
  "access.read",
  "access.manage",
]);

const VIEW_CAPABILITIES = capabilityRecord([
  "document.read",
  "message.read",
  "task.read",
  "clinical-report.read",
  "research.read",
  "access.read",
]);

const MANAGE_CAPABILITIES = capabilityRecord([
  "document.read",
  "document.write",
  "document.review",
  "review.resolve",
  "analysis.recover",
  "message.read",
  "message.write",
  "task.read",
  "task.write",
  "clinical-report.read",
  "analysis.standard.run",
  "analysis.advanced.run",
  "assistant.use",
  "research.read",
  "access.read",
]);

const PROXY_OWNER_CAPABILITIES = capabilityRecord([
  "document.read",
  "document.write",
  "document.review",
  "review.resolve",
  "analysis.recover",
  "task.read",
  "task.write",
  "clinical-report.read",
  "analysis.standard.run",
  "analysis.advanced.run",
  "assistant.use",
  "research.read",
  "access.read",
  "access.manage",
]);

const ADMIN_CAPABILITIES = capabilityRecord(PATIENT_WORKSPACE_CAPABILITIES);

function serializeDate(value: Date | null | undefined) {
  return value ? value.toISOString() : null;
}

function releaseEnabled(value: string | undefined) {
  return value === "true";
}

function withProfessionalCapability(
  capabilities: Record<PatientWorkspaceCapability, boolean>,
  enabled: boolean,
) {
  return {
    ...capabilities,
    "professional-report.run": enabled,
  };
}

/**
 * Resolves the complete, serializable patient-workspace policy result.
 * Callers must use the capability map rather than reconstructing permissions.
 */
/**
 * Resolves workspace policy for trusted server code that already authenticated
 * the actor. Resource services use this entry point so they share the same
 * confirmation, proxy, professional, flag, and billing policy as route loaders.
 */
export async function resolvePatientWorkspaceAccessForActor(
  actorId: string,
  patientId: string,
  database = db,
): Promise<PatientWorkspaceAccess> {
  const [actor, patient] = await Promise.all([
    database.query.user.findFirst({ where: eq(users.id, actorId) }),
    database.query.user.findFirst({ where: eq(users.id, patientId) }),
  ]);
  if (!actor || actor.banned || !patient || patient.banned)
    throw new Response(null, { status: 404 });
  const relationship =
    isCaregiverRole(actor.role) &&
    !(patient.isProxy && patient.proxyOwnerId === actor.id && !actor.banned)
      ? await database.query.patientCaregivers.findFirst({
          where: and(
            eq(patientCaregivers.patientId, patientId),
            eq(patientCaregivers.caregiverId, actorId),
            isNull(patientCaregivers.deletedAt),
            isNull(patientCaregivers.revokedAt),
          ),
        })
      : undefined;
  return workspaceAccessFromRecords(actor, patient, relationship);
}

// Resolve the same policy once per patient using bounded SQL for aggregate dashboards.
export async function readableReportPatients(
  actorId: string,
  patientIds: string[],
) {
  if (!patientIds.length) return new Set<string>();
  const [actor, patients] = await Promise.all([
    db.query.user.findFirst({ where: eq(users.id, actorId) }),
    db
      .select({
        patient: {
          id: users.id,
          banned: users.banned,
          isProxy: users.isProxy,
          proxyOwnerId: users.proxyOwnerId,
        },
        relationship: {
          id: patientCaregivers.id,
          status: patientCaregivers.status,
          revokedAt: patientCaregivers.revokedAt,
          deletedAt: patientCaregivers.deletedAt,
          role: patientCaregivers.role,
          relationship: patientCaregivers.relationship,
          manageConfirmedAt: patientCaregivers.manageConfirmedAt,
          manageConfirmedBy: patientCaregivers.manageConfirmedBy,
        },
      })
      .from(users)
      .leftJoin(
        patientCaregivers,
        and(
          eq(users.id, patientCaregivers.patientId),
          eq(patientCaregivers.caregiverId, actorId),
          isNull(patientCaregivers.deletedAt),
          isNull(patientCaregivers.revokedAt),
        ),
      )
      .where(
        sql`${users.id} IN (SELECT value FROM json_each(${JSON.stringify(patientIds)}))`,
      ),
  ]);
  if (!actor) throw new Response(null, { status: 404 });
  return new Set(
    patients
      .filter(
        ({ patient, relationship }) =>
          !patient.banned &&
          workspaceAccessFromRecords(actor, patient, relationship).capabilities[
            "clinical-report.read"
          ],
      )
      .map(({ patient }) => patient.id),
  );
}

// Keep the patient-facing permission sheet and the request authorizer on
// the same per-operation policy during the staged Manage rollout.
export function caregiverCapabilities(
  confirmed: boolean,
  professional = false,
) {
  const enabled =
    confirmed &&
    releaseEnabled(getRuntimeEnv().CAREGIVER_MANAGE_CAPABILITIES_V1);
  return {
    ...withProfessionalCapability(
      enabled ? MANAGE_CAPABILITIES : VIEW_CAPABILITIES,
      enabled && professional,
    ),
    "review.resolve": confirmed,
    "document.write": confirmed,
    "analysis.recover": confirmed,
  };
}

function workspaceAccessFromRecords(
  actor: typeof users.$inferSelect,
  patient: Pick<
    typeof users.$inferSelect,
    "id" | "banned" | "isProxy" | "proxyOwnerId"
  >,
  relationship:
    | Pick<
        typeof patientCaregivers.$inferSelect,
        | "id"
        | "status"
        | "role"
        | "relationship"
        | "manageConfirmedAt"
        | "manageConfirmedBy"
        | "revokedAt"
        | "deletedAt"
      >
    | null
    | undefined,
): PatientWorkspaceAccess {
  const env = getRuntimeEnv();
  const patientId = patient.id;
  const actorRole = actor.role as UserRole;
  const isProfessional =
    actor.isProfessional && PROFESSIONAL_ROLES.has(actorRole);
  const professionalReleaseEnabled = releaseEnabled(
    env.PROFESSIONAL_GRANTED_PATIENT_WORKFLOWS,
  );

  if (actor.id === patientId && isPatientRole(actorRole)) {
    return {
      actor: {
        id: actor.id,
        name: actor.name,
        role: actorRole,
        mode: "patient",
        isProfessional: false,
      },
      patientId,
      effectiveAccess: "owner",
      confirmationState: "not-required",
      capabilities: PATIENT_CAPABILITIES,
      relationship: null,
      billingOwner: { userId: patientId, source: "patient" },
    };
  }

  if (isAdminRole(actorRole)) {
    return {
      actor: {
        id: actor.id,
        name: actor.name,
        role: actorRole,
        mode: "administrator",
        isProfessional: false,
      },
      patientId,
      effectiveAccess: "administrator",
      confirmationState: "not-required",
      capabilities: ADMIN_CAPABILITIES,
      relationship: null,
      billingOwner: { userId: patientId, source: "patient" },
    };
  }

  if (!isCaregiverRole(actorRole)) {
    return noAccess(actor.id, actor.name, actorRole, patientId, isProfessional);
  }

  if (patient.isProxy && patient.proxyOwnerId === actor.id && !actor.banned) {
    return {
      actor: {
        id: actor.id,
        name: actor.name,
        role: actorRole,
        mode: "proxy-owner",
        isProfessional,
      },
      patientId,
      effectiveAccess: "owner",
      confirmationState: "not-required",
      capabilities: withProfessionalCapability(
        PROXY_OWNER_CAPABILITIES,
        isProfessional && professionalReleaseEnabled,
      ),
      relationship: null,
      billingOwner: { userId: actor.id, source: "initiating-actor" },
    };
  }

  if (
    relationship?.status !== "accepted" ||
    relationship.revokedAt ||
    relationship.deletedAt
  ) {
    return noAccess(actor.id, actor.name, actorRole, patientId, isProfessional);
  }

  const isConfirmedManage =
    relationship.role === "manage" &&
    relationship.manageConfirmedAt !== null &&
    relationship.manageConfirmedBy === patientId;
  const manageReleaseEnabled = releaseEnabled(
    env.CAREGIVER_MANAGE_CAPABILITIES_V1,
  );
  const effectiveManage = isConfirmedManage && manageReleaseEnabled;
  const confirmationState =
    relationship.role === "manage"
      ? isConfirmedManage
        ? "confirmed"
        : "pending"
      : "not-required";

  return {
    actor: {
      id: actor.id,
      name: actor.name,
      role: actorRole,
      mode: "caregiver",
      isProfessional,
    },
    patientId,
    effectiveAccess: effectiveManage ? "manage" : "view",
    confirmationState,
    capabilities: caregiverCapabilities(
      isConfirmedManage,
      isProfessional && professionalReleaseEnabled,
    ),
    relationship: {
      id: relationship.id,
      status: relationship.status,
      role: relationship.role,
      relationship: relationship.relationship,
      manageConfirmedAt: serializeDate(relationship.manageConfirmedAt),
      manageConfirmedBy: relationship.manageConfirmedBy,
    },
    billingOwner: { userId: actor.id, source: "initiating-actor" },
  };
}

function noAccess(
  actorId: string,
  actorName: string | null,
  role: UserRole,
  patientId: string,
  isProfessional: boolean,
): PatientWorkspaceAccess {
  return {
    actor: {
      id: actorId,
      name: actorName,
      role,
      mode: "caregiver",
      isProfessional,
    },
    patientId,
    effectiveAccess: "none",
    confirmationState: "not-required",
    capabilities: capabilityRecord([]),
    relationship: null,
    billingOwner: { userId: actorId, source: "initiating-actor" },
  };
}

export function recordPatientWorkspaceCapabilityDecision(
  access: PatientWorkspaceAccess,
  capability: PatientWorkspaceCapability,
  allowed: boolean,
) {
  const env = getRuntimeEnv();
  const metrics = createMetricsDispatcher({
    dataset: env.METRICS,
    scope: "app",
  });
  metrics.record("patient_workspace.capability", {
    dims: {
      capability,
      allowed,
      actorMode: access.actor.mode,
      actorRole: access.actor.role,
      effectiveAccess: access.effectiveAccess,
      confirmationState: access.confirmationState,
      professional: access.actor.isProfessional,
      billingSource: access.billingOwner.source,
    },
  });
}
