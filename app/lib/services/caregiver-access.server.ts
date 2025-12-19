import { and, eq, isNull, or } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { patientCaregivers, user } from "~/lib/database/schema";

export type CaregiverRelationshipStatus = "pending" | "accepted" | "revoked";

export type CaregiverAccessLevel = "view" | "edit";

export type CaregiverRelationship = {
  id: string;
  patientId: string;
  caregiverId: string;
  status: CaregiverRelationshipStatus;
  relationship: string | null;
  accessLevel: CaregiverAccessLevel;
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
};

export type CaregiverRelationshipWithUsers = CaregiverRelationship & {
  patient: PatientInfo;
  caregiver: CaregiverInfo;
};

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
    throw new Error("Support team member email is required.");
  }

  // Check if caregiver user exists
  let caregiver = await db.query.user.findFirst({
    where: eq(user.email, trimmedEmail),
  });

  const isNewCaregiver = !caregiver;

  // If caregiver doesn't exist, create a pending user account
  if (!caregiver) {
    const now = new Date();
    const caregiverId = crypto.randomUUID();
    await db.insert(user).values({
      id: caregiverId,
      email: trimmedEmail,
      name: trimmedEmail.split("@")[0] ?? "Support Team Member",
      emailVerified: false,
      role: "caregiver_support",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    caregiver = await db.query.user.findFirst({
      where: eq(user.email, trimmedEmail),
    });

    if (!caregiver) {
      throw new Error("Failed to create caregiver user.");
    }
  }

  // Check for existing relationship
  const existing = await db.query.patientCaregivers.findFirst({
    where: and(
      eq(patientCaregivers.patientId, patientId),
      eq(patientCaregivers.caregiverId, caregiver.id),
    ),
  });

  const now = new Date();
  // Set invitation to expire in 14 days
  const expiresAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  if (existing) {
    // If relationship was revoked, reactivate it
    if (existing.status === "revoked") {
      await db
        .update(patientCaregivers)
        .set({
          status: "pending",
          relationship: relationship ?? existing.relationship,
          invitedBy,
          invitedAt: now,
          invitationExpiresAt: expiresAt,
          acceptedAt: null,
          revokedAt: null,
          updatedAt: now,
        })
        .where(eq(patientCaregivers.id, existing.id));
      return { relationshipId: existing.id, isNewCaregiver };
    }

    throw new Error(
      "This caregiver already has an active or pending invitation.",
    );
  }

  // Create new relationship
  const relationshipId = crypto.randomUUID();
  await db.insert(patientCaregivers).values({
    id: relationshipId,
    patientId,
    caregiverId: caregiver.id,
    status: "pending",
    relationship: relationship ?? null,
    accessLevel: "view",
    invitedBy,
    invitedAt: now,
    invitationExpiresAt: expiresAt,
    acceptedAt: null,
    revokedAt: null,
    deletedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  return { relationshipId, isNewCaregiver };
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
  const relationship = await db.query.patientCaregivers.findFirst({
    where: eq(patientCaregivers.id, relationshipId),
  });

  if (!relationship) {
    throw new Error("Invitation not found.");
  }

  if (relationship.patientId !== patientId) {
    throw new Error("You are not authorized to resend this invitation.");
  }

  if (relationship.status !== "pending") {
    throw new Error("Only pending invitations can be resent.");
  }

  const now = new Date();
  const expiresAt = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  await db
    .update(patientCaregivers)
    .set({
      invitedAt: now,
      invitationExpiresAt: expiresAt,
      updatedAt: now,
    })
    .where(eq(patientCaregivers.id, relationshipId));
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
    throw new Error("Invitation not found.");
  }

  if (relationship.caregiverId !== caregiverId) {
    throw new Error("You are not authorized to accept this invitation.");
  }

  if (relationship.status !== "pending") {
    throw new Error("This invitation is no longer pending.");
  }

  const now = new Date();
  await db
    .update(patientCaregivers)
    .set({
      status: "accepted",
      acceptedAt: now,
      updatedAt: now,
    })
    .where(eq(patientCaregivers.id, relationshipId));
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
  const relationship = await db.query.patientCaregivers.findFirst({
    where: eq(patientCaregivers.id, relationshipId),
  });

  if (!relationship) {
    throw new Error("Relationship not found.");
  }

  // Only the patient or the caregiver can revoke
  if (
    relationship.patientId !== actorId &&
    relationship.caregiverId !== actorId
  ) {
    throw new Error("You are not authorized to revoke this access.");
  }

  if (relationship.status === "revoked") {
    throw new Error("This access has already been revoked.");
  }

  const now = new Date();
  await db
    .update(patientCaregivers)
    .set({
      status: "revoked",
      revokedAt: now,
      updatedAt: now,
    })
    .where(eq(patientCaregivers.id, relationshipId));
}

/**
 * Get all caregivers for a patient.
 */
export async function getPatientCaregivers(
  patientId: string,
): Promise<CaregiverRelationshipWithUsers[]> {
  const relationships = await db
    .select({
      id: patientCaregivers.id,
      patientId: patientCaregivers.patientId,
      caregiverId: patientCaregivers.caregiverId,
      status: patientCaregivers.status,
      relationship: patientCaregivers.relationship,
      accessLevel: patientCaregivers.accessLevel,
      invitedBy: patientCaregivers.invitedBy,
      invitedAt: patientCaregivers.invitedAt,
      invitationExpiresAt: patientCaregivers.invitationExpiresAt,
      acceptedAt: patientCaregivers.acceptedAt,
      revokedAt: patientCaregivers.revokedAt,
      deletedAt: patientCaregivers.deletedAt,
      createdAt: patientCaregivers.createdAt,
      updatedAt: patientCaregivers.updatedAt,
      patientName: user.name,
      patientEmail: user.email,
    })
    .from(patientCaregivers)
    .innerJoin(user, eq(patientCaregivers.patientId, user.id))
    .where(
      and(
        eq(patientCaregivers.patientId, patientId),
        isNull(patientCaregivers.deletedAt),
      ),
    )
    .orderBy(patientCaregivers.createdAt);

  // Fetch caregiver details separately
  const caregiverIds = relationships.map((r) => r.caregiverId);
  const caregivers =
    caregiverIds.length === 0
      ? []
      : await db.query.user.findMany({
          where:
            caregiverIds.length === 1 && caregiverIds[0]
              ? eq(user.id, caregiverIds[0])
              : or(...caregiverIds.map((id) => eq(user.id, id))),
        });

  const caregiverMap = new Map(caregivers.map((c) => [c.id, c]));

  return relationships.map((r) => {
    const caregiver = caregiverMap.get(r.caregiverId);
    if (!caregiver) {
      throw new Error(`Caregiver ${r.caregiverId} not found`);
    }

    return {
      id: r.id,
      patientId: r.patientId,
      caregiverId: r.caregiverId,
      status: r.status as CaregiverRelationshipStatus,
      relationship: r.relationship,
      accessLevel: r.accessLevel as CaregiverAccessLevel,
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
        id: caregiver.id,
        name: caregiver.name,
        email: caregiver.email,
      },
    };
  });
}

/**
 * Get all patients a caregiver has access to.
 */
export async function getCaregiverPatients(
  caregiverId: string,
): Promise<CaregiverRelationshipWithUsers[]> {
  const relationships = await db
    .select({
      id: patientCaregivers.id,
      patientId: patientCaregivers.patientId,
      caregiverId: patientCaregivers.caregiverId,
      status: patientCaregivers.status,
      relationship: patientCaregivers.relationship,
      accessLevel: patientCaregivers.accessLevel,
      invitedBy: patientCaregivers.invitedBy,
      invitedAt: patientCaregivers.invitedAt,
      invitationExpiresAt: patientCaregivers.invitationExpiresAt,
      acceptedAt: patientCaregivers.acceptedAt,
      revokedAt: patientCaregivers.revokedAt,
      deletedAt: patientCaregivers.deletedAt,
      createdAt: patientCaregivers.createdAt,
      updatedAt: patientCaregivers.updatedAt,
      caregiverName: user.name,
      caregiverEmail: user.email,
    })
    .from(patientCaregivers)
    .innerJoin(user, eq(patientCaregivers.caregiverId, user.id))
    .where(
      and(
        eq(patientCaregivers.caregiverId, caregiverId),
        isNull(patientCaregivers.deletedAt),
      ),
    )
    .orderBy(patientCaregivers.createdAt);

  // Fetch patient details separately
  const patientIds = relationships.map((r) => r.patientId);
  const patients =
    patientIds.length === 0
      ? []
      : await db.query.user.findMany({
          where:
            patientIds.length === 1 && patientIds[0]
              ? eq(user.id, patientIds[0])
              : or(...patientIds.map((id) => eq(user.id, id))),
        });

  const patientMap = new Map(patients.map((p) => [p.id, p]));

  return relationships.map((r) => {
    const patient = patientMap.get(r.patientId);
    if (!patient) {
      throw new Error(`Patient ${r.patientId} not found`);
    }

    return {
      id: r.id,
      patientId: r.patientId,
      caregiverId: r.caregiverId,
      status: r.status as CaregiverRelationshipStatus,
      relationship: r.relationship,
      accessLevel: r.accessLevel as CaregiverAccessLevel,
      invitedBy: r.invitedBy,
      invitedAt: r.invitedAt,
      invitationExpiresAt: r.invitationExpiresAt,
      acceptedAt: r.acceptedAt,
      revokedAt: r.revokedAt,
      deletedAt: r.deletedAt,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      patient: {
        id: patient.id,
        name: patient.name,
        email: patient.email,
      },
      caregiver: {
        id: r.caregiverId,
        name: r.caregiverName,
        email: r.caregiverEmail,
      },
    };
  });
}

export async function updateCaregiverAccessLevel({
  relationshipId,
  actorId,
  accessLevel,
}: {
  relationshipId: string;
  actorId: string;
  accessLevel: CaregiverAccessLevel;
}): Promise<void> {
  const relationship = await db.query.patientCaregivers.findFirst({
    where: eq(patientCaregivers.id, relationshipId),
  });

  if (!relationship) {
    throw new Error("Relationship not found.");
  }

  if (relationship.patientId !== actorId) {
    throw new Error("Only the patient can update support team permissions.");
  }

  if (relationship.accessLevel === accessLevel) {
    return;
  }

  const now = new Date();
  await db
    .update(patientCaregivers)
    .set({ accessLevel, updatedAt: now })
    .where(eq(patientCaregivers.id, relationshipId));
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
  const relationship = await db.query.patientCaregivers.findFirst({
    where: and(
      eq(patientCaregivers.patientId, patientId),
      eq(patientCaregivers.caregiverId, caregiverId),
      eq(patientCaregivers.status, "accepted"),
      isNull(patientCaregivers.deletedAt),
    ),
  });

  return !!relationship;
}

/**
 * Get a specific relationship by ID.
 */
export async function getRelationship(
  relationshipId: string,
): Promise<CaregiverRelationshipWithUsers | null> {
  const relationship = await db
    .select({
      id: patientCaregivers.id,
      patientId: patientCaregivers.patientId,
      caregiverId: patientCaregivers.caregiverId,
      status: patientCaregivers.status,
      relationship: patientCaregivers.relationship,
      accessLevel: patientCaregivers.accessLevel,
      invitedBy: patientCaregivers.invitedBy,
      invitedAt: patientCaregivers.invitedAt,
      invitationExpiresAt: patientCaregivers.invitationExpiresAt,
      acceptedAt: patientCaregivers.acceptedAt,
      revokedAt: patientCaregivers.revokedAt,
      deletedAt: patientCaregivers.deletedAt,
      createdAt: patientCaregivers.createdAt,
      updatedAt: patientCaregivers.updatedAt,
    })
    .from(patientCaregivers)
    .where(eq(patientCaregivers.id, relationshipId))
    .limit(1);

  if (!relationship || relationship.length === 0) {
    return null;
  }

  const r = relationship[0];
  if (!r) {
    return null;
  }

  // Fetch patient and caregiver details
  const [patient, caregiver] = await Promise.all([
    db.query.user.findFirst({ where: eq(user.id, r.patientId) }),
    db.query.user.findFirst({ where: eq(user.id, r.caregiverId) }),
  ]);

  if (!patient || !caregiver) {
    return null;
  }

  return {
    id: r.id,
    patientId: r.patientId,
    caregiverId: r.caregiverId,
    status: r.status as CaregiverRelationshipStatus,
    relationship: r.relationship,
    accessLevel: r.accessLevel as CaregiverAccessLevel,
    invitedBy: r.invitedBy,
    invitedAt: r.invitedAt,
    invitationExpiresAt: r.invitationExpiresAt,
    acceptedAt: r.acceptedAt,
    revokedAt: r.revokedAt,
    deletedAt: r.deletedAt,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
    patient: {
      id: patient.id,
      name: patient.name,
      email: patient.email,
    },
    caregiver: {
      id: caregiver.id,
      name: caregiver.name,
      email: caregiver.email,
    },
  };
}
