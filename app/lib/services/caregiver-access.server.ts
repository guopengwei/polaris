import { and, eq, gt, inArray, isNull, or, type SQL, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { CAREGIVER_ROLE_VALUES, isCaregiverRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { patientCaregivers, todo, user } from "~/lib/database/schema";
import {
  caregiverCapabilities,
  resolvePatientWorkspaceAccessForActor,
} from "~/lib/services/patient-workspace-access.server";
import { pendingTask } from "~/lib/task-state.server";
import type { SupportTaskItem } from "~/lib/types/support";
import {
  emailInvitationView,
  inviteCaregiverEmail,
  listEmailInvitations,
  mutateEmailInvitation,
} from "./caregiver-email-invitations.server";
import {
  createCaregiverGrant,
  revokedGrant,
} from "./caregiver-lifecycle.server";

export type CaregiverRelationshipStatus = "pending" | "accepted" | "revoked";

export type CaregiverAccessLevel = "view" | "edit";

export type CaregiverRelationship = {
  grantRevision?: number;
  writes?: { documents: boolean; messages: boolean; tasks: boolean };
  id: string;
  patientId: string;
  caregiverId: string;
  status: CaregiverRelationshipStatus;
  relationship: string | null;
  accessLevel: CaregiverAccessLevel;
  permissionRole: "view" | "manage";
  manageConfirmationState: "not-required" | "pending" | "confirmed";
  manageConfirmedAt: Date | null;
  manageConfirmedBy: string | null;
  invitedBy: string | null;
  invitedAt: Date;
  invitationExpiresAt: Date | null;
  acceptedAt: Date | null;
  revokedAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type PatientInfo = {
  id: string;
  name: string;
  email: string;
};

export type CaregiverInfo = {
  id: string;
  name: string;
  email: string;
  image: string | null;
};

export type CaregiverRelationshipWithUsers = CaregiverRelationship & {
  patient: PatientInfo;
  caregiver: CaregiverInfo;
};

const INVITATION_EXPIRY_MS = 14 * 24 * 60 * 60 * 1000;

function buildInvitationExpiry(now: Date) {
  return new Date(now.getTime() + INVITATION_EXPIRY_MS);
}

function isInvitationExpired(
  invitationExpiresAt: Date | null,
  now = new Date(),
) {
  return (
    invitationExpiresAt !== null &&
    invitationExpiresAt.getTime() <= now.getTime()
  );
}

function resolveRelationshipAccessLevel(input: {
  role: string | null;
  accessLevel: string | null;
  manageConfirmedAt?: Date | null;
  manageConfirmedBy?: string | null;
  patientId?: string;
}) {
  return input.role === "manage" &&
    input.manageConfirmedAt !== null &&
    input.manageConfirmedAt !== undefined &&
    (!input.patientId || input.manageConfirmedBy === input.patientId)
    ? "edit"
    : "view";
}

/**
 * Invite a caregiver to access a patient's data.
 * Creates a pending relationship that the caregiver must accept.
 */
export async function inviteCaregiver({
  patientId,
  caregiverEmail,
  relationship,
  invitedBy,
}: {
  patientId: string;
  caregiverEmail: string;
  relationship?: string;
  invitedBy: string;
}): Promise<{ relationshipId: string; isNewCaregiver: boolean }> {
  const trimmedEmail = caregiverEmail.trim().toLowerCase();
  if (!trimmedEmail) {
    throw new Error("email-required");
  }

  // Check if caregiver user exists
  const caregiver = await db.query.user.findFirst({
    where: eq(user.email, trimmedEmail),
  });

  if (!caregiver?.emailVerified)
    return inviteCaregiverEmail({
      patientId,
      email: trimmedEmail,
      relationship,
      invitedBy,
    });

  const relationshipId = await createCaregiverGrant({
    patientId,
    caregiverId: caregiver.id,
    invitedBy,
    relationship: relationship ?? null,
    duplicateError: "already-invited",
  });
  return { relationshipId, isNewCaregiver: false };
}

/**
 * Resend a pending caregiver invitation.
 * Extends the expiration date by 14 days from now.
 */
export async function resendInvitation({
  relationshipId,
  patientId,
}: {
  relationshipId: string;
  patientId: string;
}): Promise<void> {
  if (await mutateEmailInvitation(relationshipId, patientId, "resend")) return;
  const relationship = await db.query.patientCaregivers.findFirst({
    where: eq(patientCaregivers.id, relationshipId),
  });

  if (!relationship) {
    throw new Error("invitation-not-found");
  }

  if (relationship.patientId !== patientId) {
    throw new Error("forbidden");
  }

  if (relationship.status !== "pending") {
    throw new Error("invitation-not-pending");
  }

  const now = new Date();
  const expiresAt = buildInvitationExpiry(now);

  const [updated] = await db
    .update(patientCaregivers)
    .set({
      invitedAt: now,
      invitationExpiresAt: expiresAt,
      updatedAt: now,
    })
    .where(
      and(
        eq(patientCaregivers.id, relationshipId),
        eq(patientCaregivers.status, "pending"),
        isNull(patientCaregivers.revokedAt),
        isNull(patientCaregivers.acceptedAt),
        isNull(patientCaregivers.deletedAt),
        eq(patientCaregivers.patientId, patientId),
      ),
    )
    .returning({ id: patientCaregivers.id });
  if (!updated) throw new Error("invitation-not-pending");
}

/**
 * Accept a caregiver invitation.
 * Only the invited caregiver can accept their own invitation.
 */
export async function acceptInvitation({
  relationshipId,
  caregiverId,
}: {
  relationshipId: string;
  caregiverId: string;
}): Promise<void> {
  const relationship = await db.query.patientCaregivers.findFirst({
    where: eq(patientCaregivers.id, relationshipId),
  });

  if (!relationship) {
    throw new Error("invitation-not-found");
  }

  if (relationship.caregiverId !== caregiverId) {
    throw new Error("forbidden");
  }

  if (relationship.status !== "pending") {
    throw new Error("invitation-not-pending");
  }

  const now = new Date();
  if (isInvitationExpired(relationship.invitationExpiresAt, now)) {
    throw new Error("invitation-expired");
  }

  const [updated] = await db
    .update(patientCaregivers)
    .set({
      status: "accepted",
      acceptedAt: now,
      updatedAt: now,
    })
    .where(
      and(
        eq(patientCaregivers.id, relationshipId),
        eq(patientCaregivers.status, "pending"),
        isNull(patientCaregivers.revokedAt),
        isNull(patientCaregivers.acceptedAt),
        isNull(patientCaregivers.deletedAt),
        eq(patientCaregivers.caregiverId, caregiverId),
        or(
          isNull(patientCaregivers.invitationExpiresAt),
          gt(patientCaregivers.invitationExpiresAt, now),
        ),
      ),
    )
    .returning({ id: patientCaregivers.id });
  if (!updated) throw new Error("invitation-not-pending");
}

/**
 * Revoke a caregiver's access to a patient's data.
 * Can be done by the patient or the caregiver themselves.
 */
export async function revokeAccess({
  relationshipId,
  actorId,
}: {
  relationshipId: string;
  actorId: string;
}): Promise<void> {
  if (await mutateEmailInvitation(relationshipId, actorId, "revoke")) return;
  const relationship = await db.query.patientCaregivers.findFirst({
    where: eq(patientCaregivers.id, relationshipId),
  });

  if (!relationship) {
    throw new Error("relationship-not-found");
  }

  // Only the patient or the caregiver can revoke
  if (
    relationship.patientId !== actorId &&
    relationship.caregiverId !== actorId
  ) {
    throw new Error("forbidden");
  }

  if (relationship.status === "revoked") {
    throw new Error("already-revoked");
  }

  const now = new Date();
  const [updated] = await db
    .update(patientCaregivers)
    .set(revokedGrant(now))
    .where(
      and(
        eq(patientCaregivers.id, relationshipId),
        eq(patientCaregivers.patientId, relationship.patientId),
        eq(patientCaregivers.caregiverId, relationship.caregiverId),
        isNull(patientCaregivers.deletedAt),
        or(
          eq(patientCaregivers.status, "accepted"),
          eq(patientCaregivers.status, "pending"),
        ),
      ),
    )
    .returning({ id: patientCaregivers.id });
  if (!updated) throw new Error("already-revoked");
}

/**
 * Get all caregivers for a patient.
 */
export async function getPatientCaregivers(
  patientId: string,
): Promise<CaregiverRelationshipWithUsers[]> {
  const relationships = await readRelationships(
    eq(patientCaregivers.patientId, patientId),
  );
  return [...relationships, ...(await listEmailInvitations(patientId))];
}

export type ActiveCaregiverGrant = CaregiverRelationshipWithUsers & {
  status: "accepted";
};
export type PendingCaregiverInvite = {
  accessLevel?: never;
  id: string;
  status: "pending";
  patient: { name: string };
  invitedAt: Date;
  invitationExpiresAt: Date | null;
};
export type CaregiverRosterEntry =
  | ActiveCaregiverGrant
  | PendingCaregiverInvite;

export async function getCaregiverPatients(
  caregiverId: string,
): Promise<CaregiverRosterEntry[]> {
  const grants = await readRelationships(
    eq(patientCaregivers.caregiverId, caregiverId),
    true,
  );
  return grants.map((g) =>
    g.status === "accepted"
      ? { ...g, status: "accepted" }
      : {
          id: g.id,
          status: "pending",
          patient: { name: g.patient.name },
          invitedAt: g.invitedAt,
          invitationExpiresAt: g.invitationExpiresAt,
        },
  );
}

async function readRelationships(
  scope: SQL,
  roster = false,
): Promise<CaregiverRelationshipWithUsers[]> {
  const patient = alias(user, "patient");
  const eligible = roster
    ? and(
        eq(patient.role, "patient"),
        eq(patient.banned, false),
        inArray(user.role, CAREGIVER_ROLE_VALUES),
        eq(user.banned, false),
        isNull(patientCaregivers.revokedAt),
        or(
          eq(patientCaregivers.status, "accepted"),
          and(
            eq(patientCaregivers.status, "pending"),
            isNull(patientCaregivers.acceptedAt),
            eq(user.emailVerified, true),
            gt(patientCaregivers.invitationExpiresAt, new Date()),
          ),
        ),
      )
    : undefined;
  const relationships = await db
    .select({
      id: patientCaregivers.id,
      grantRevision: patientCaregivers.grantRevision,
      caregiverRole: user.role,
      caregiverBanned: user.banned,
      patientId: patientCaregivers.patientId,
      caregiverId: patientCaregivers.caregiverId,
      status: patientCaregivers.status,
      relationship: patientCaregivers.relationship,
      role: patientCaregivers.role,
      accessLevel: patientCaregivers.accessLevel,
      manageConfirmedAt: patientCaregivers.manageConfirmedAt,
      manageConfirmedBy: patientCaregivers.manageConfirmedBy,
      invitedBy: patientCaregivers.invitedBy,
      invitedAt: patientCaregivers.invitedAt,
      invitationExpiresAt: patientCaregivers.invitationExpiresAt,
      acceptedAt: patientCaregivers.acceptedAt,
      revokedAt: patientCaregivers.revokedAt,
      deletedAt: patientCaregivers.deletedAt,
      createdAt: patientCaregivers.createdAt,
      updatedAt: patientCaregivers.updatedAt,
      patientName: patient.name,
      patientEmail: roster
        ? sql<string>`CASE WHEN ${patientCaregivers.status}='accepted' THEN ${patient.email} ELSE '' END`
        : patient.email,
      caregiverName: user.name,
      caregiverEmail: user.email,
      caregiverImage: user.image,
    })
    .from(patientCaregivers)
    .innerJoin(patient, eq(patient.id, patientCaregivers.patientId))
    .innerJoin(user, eq(patientCaregivers.caregiverId, user.id))
    .where(and(scope, eligible, isNull(patientCaregivers.deletedAt)))
    .orderBy(patientCaregivers.createdAt);

  return relationships.map((r) => {
    const accessLevel = resolveRelationshipAccessLevel(r);
    const permissions = caregiverCapabilities(
      accessLevel === "edit" &&
        r.status === "accepted" &&
        !r.revokedAt &&
        !r.caregiverBanned &&
        isCaregiverRole(r.caregiverRole),
    );
    return {
      grantRevision: r.grantRevision,
      writes: {
        documents: permissions["document.write"],
        messages: permissions["message.write"],
        tasks: permissions["task.write"],
      },
      id: r.id,
      patientId: r.patientId,
      caregiverId: r.caregiverId,
      status: r.revokedAt ? "revoked" : r.status,
      relationship: r.relationship,
      accessLevel,
      permissionRole: r.role,
      manageConfirmationState:
        r.role === "manage"
          ? accessLevel === "edit"
            ? "confirmed"
            : "pending"
          : "not-required",
      manageConfirmedAt: r.manageConfirmedAt,
      manageConfirmedBy: r.manageConfirmedBy,
      invitedBy: r.invitedBy,
      invitedAt: r.invitedAt,
      invitationExpiresAt: r.invitationExpiresAt,
      acceptedAt: r.acceptedAt,
      revokedAt: r.revokedAt,
      deletedAt: r.deletedAt,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      patient: {
        id: r.patientId,
        name: r.patientName,
        email: r.patientEmail,
      },
      caregiver: {
        id: r.caregiverId,
        name: r.caregiverName,
        email: r.caregiverEmail,
        image: r.caregiverImage,
      },
    };
  });
}

export async function updateCaregiverAccessLevel({
  relationshipId,
  actorId,
  accessLevel,
  grantRevision,
}: {
  relationshipId: string;
  actorId: string;
  accessLevel: CaregiverAccessLevel;
  grantRevision?: number;
}) {
  const relationship = await db.query.patientCaregivers.findFirst({
    where: eq(patientCaregivers.id, relationshipId),
  });

  if (!relationship) {
    throw new Error("relationship-not-found");
  }

  if (relationship.patientId !== actorId) {
    throw new Error("forbidden");
  }

  if (
    relationship.status !== "accepted" ||
    relationship.deletedAt ||
    relationship.revokedAt
  )
    throw new Error("relationship-not-found");
  const currentAccessLevel = resolveRelationshipAccessLevel(relationship);

  const observed = grantRevision ?? relationship.grantRevision;
  if (observed !== relationship.grantRevision)
    throw new Error("relationship-not-found");
  if (
    currentAccessLevel === accessLevel &&
    relationship.role === (accessLevel === "edit" ? "manage" : "view")
  )
    return null;
  const decision =
    accessLevel === "edit" ? "approve_manage_access" : "deny_manage_access";
  const id = crypto.randomUUID();
  // 0102 projects the decision in the same statement. Its audit row also
  // resolves all earlier requests on this exact relationship.
  const applied = await db.get<{ id: string }>(sql`
    INSERT INTO support_audit_entries (id,actor_id,patient_id,resource_type,resource_id,action,metadata,created_at)
    SELECT ${id},${actorId},g.patient_id,'caregiver_access',g.id,${decision},
      json_object('decisionVersion',1,'decision',${decision},'source','patient_toggle',
        'grantRevision',g.grant_revision,'caregiverId',g.caregiver_id,'previousLevel',${currentAccessLevel}),unixepoch()
    FROM patient_caregivers g
    WHERE g.id=${relationshipId} AND g.patient_id=${actorId} AND g.status='accepted'
      AND g.grant_revision=${observed} AND g.revoked_at IS NULL AND g.deleted_at IS NULL
      AND EXISTS (SELECT 1 FROM sqlite_master WHERE type='trigger' AND name='apply_caregiver_access_decision')
    RETURNING id`);
  if (!applied) throw new Error("relationship-not-found");
  return applied.id;
}

/**
 * Check if a caregiver has access to a patient's data.
 * Returns true only if the relationship is accepted.
 */
export async function hasCaregiverAccess({
  patientId,
  caregiverId,
}: {
  patientId: string;
  caregiverId: string;
}): Promise<boolean> {
  return hasCaregiverCapability({
    patientId,
    caregiverId,
    requiredAccessLevel: "view",
  });
}

export async function hasCaregiverCapability({
  patientId,
  caregiverId,
  requiredAccessLevel = "view",
}: {
  patientId: string;
  caregiverId: string;
  requiredAccessLevel?: CaregiverAccessLevel;
}): Promise<boolean> {
  try {
    const access = await resolvePatientWorkspaceAccessForActor(
      caregiverId,
      patientId,
    );
    return access.capabilities[
      requiredAccessLevel === "edit" ? "document.write" : "document.read"
    ];
  } catch {
    return false;
  }
}

/**
 * Get a specific relationship by ID.
 */
export async function getRelationship(
  relationshipId: string,
): Promise<CaregiverRelationshipWithUsers | null> {
  const [relationship] = await readRelationships(
    eq(patientCaregivers.id, relationshipId),
  );
  return relationship ?? emailInvitationView(relationshipId);
}

export async function getUpcomingCaregiverTasks(
  caregiverId: string,
  limit = 5,
): Promise<
  Array<SupportTaskItem & { patientId: string; patientName: string }>
> {
  const rows = await db
    .select({
      id: todo.id,
      title: todo.title,
      description: todo.notes,
      dueDate: todo.dueDate,
      priority: todo.priority,
      position: todo.position,
      patientId: todo.patientId,
      patientName: user.name,
    })
    .from(todo)
    .innerJoin(user, eq(todo.patientId, user.id))
    .innerJoin(
      patientCaregivers,
      eq(patientCaregivers.patientId, todo.patientId),
    )
    .where(
      and(
        eq(patientCaregivers.caregiverId, caregiverId),
        eq(patientCaregivers.status, "accepted"),
        isNull(patientCaregivers.revokedAt),
        isNull(patientCaregivers.deletedAt),
        eq(user.banned, false),
        pendingTask,
      ),
    )
    .orderBy(todo.dueDate, todo.priority)
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description ?? null,
    dueDate: row.dueDate ? row.dueDate.toISOString() : null,
    priority: (row.priority ?? "normal") as SupportTaskItem["priority"],
    position: row.position ?? 0,
    assignee: null, // Assignee not needed for overview
    patientId: row.patientId,
    patientName: row.patientName,
  }));
}
