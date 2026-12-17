import { and, eq, lte, or, type SQL } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import { caregiverEmailInvitations, user } from "~/lib/database/schema";
import type { CaregiverRelationshipWithUsers } from "./caregiver-access.server";

const TTL = 14 * 24 * 60 * 60 * 1000;
export async function inviteCaregiverEmail(input: {
  patientId: string;
  email: string;
  relationship?: string;
  invitedBy: string;
}) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + TTL);
  const id = crypto.randomUUID();
  const [invitation] = await db
    .insert(caregiverEmailInvitations)
    .values({
      id,
      patientId: input.patientId,
      email: input.email,
      relationship: input.relationship ?? null,
      invitedBy: input.invitedBy,
      invitedAt: now,
      expiresAt,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        caregiverEmailInvitations.patientId,
        caregiverEmailInvitations.email,
      ],
      set: {
        id,
        createdAt: now,
        legacyUserId: null,
        status: "pending",
        relationship: input.relationship ?? null,
        invitedBy: input.invitedBy,
        invitedAt: now,
        expiresAt,
        updatedAt: now,
      },
      setWhere: or(
        eq(caregiverEmailInvitations.status, "revoked"),
        lte(caregiverEmailInvitations.expiresAt, now),
      ),
    })
    .returning({ id: caregiverEmailInvitations.id });
  if (!invitation) throw new Error("already-invited");
  return { relationshipId: invitation.id, isNewCaregiver: true };
}

export async function emailInvitationView(
  id: string,
): Promise<CaregiverRelationshipWithUsers | null> {
  const [invitation] = await readEmailInvitations(
    eq(caregiverEmailInvitations.id, id),
  );
  return invitation ?? null;
}

export function listEmailInvitations(patientId: string) {
  return readEmailInvitations(
    eq(caregiverEmailInvitations.patientId, patientId),
  );
}

async function readEmailInvitations(
  scope: SQL,
): Promise<CaregiverRelationshipWithUsers[]> {
  const invitations = await db
    .select({
      row: caregiverEmailInvitations,
      patient: { id: user.id, name: user.name, email: user.email },
    })
    .from(caregiverEmailInvitations)
    .innerJoin(user, eq(user.id, caregiverEmailInvitations.patientId))
    .where(scope);
  return invitations.map(({ row, patient }) => ({
    id: row.id,
    patientId: row.patientId,
    caregiverId: `invitation:${row.id}`,
    status: row.status,
    relationship: row.relationship,
    accessLevel: "view",
    permissionRole: "view",
    manageConfirmationState: "not-required",
    manageConfirmedAt: null,
    manageConfirmedBy: null,
    invitedBy: row.invitedBy,
    invitedAt: row.invitedAt,
    invitationExpiresAt: row.expiresAt,
    acceptedAt: null,
    revokedAt: row.status === "revoked" ? row.updatedAt : null,
    deletedAt: null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    patient,
    caregiver: {
      id: `invitation:${row.id}`,
      name: row.email,
      email: row.email,
      image: null,
    },
  }));
}

export async function mutateEmailInvitation(
  id: string,
  actorId: string,
  intent: "resend" | "revoke",
): Promise<boolean> {
  const row = await db.query.caregiverEmailInvitations.findFirst({
    where: eq(caregiverEmailInvitations.id, id),
  });
  if (!row) return false;
  if (row.patientId !== actorId) throw new Error("forbidden");
  if (intent === "resend" && row.status !== "pending")
    throw new Error("invitation-not-pending");
  const now = new Date();
  const [updated] = await db
    .update(caregiverEmailInvitations)
    .set(
      intent === "revoke"
        ? { status: "revoked", updatedAt: now }
        : {
            invitedAt: now,
            expiresAt: new Date(now.getTime() + TTL),
            updatedAt: now,
          },
    )
    .where(
      and(
        eq(caregiverEmailInvitations.id, id),
        eq(caregiverEmailInvitations.patientId, actorId),
        eq(caregiverEmailInvitations.status, "pending"),
      ),
    )
    .returning({ id: caregiverEmailInvitations.id });
  // Verification may have moved the same ID to the bound table between reads.
  return !!updated;
}
