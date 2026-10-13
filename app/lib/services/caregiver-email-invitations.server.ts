import { and, eq } from "drizzle-orm";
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
  const existing = await db.query.caregiverEmailInvitations.findFirst({
    where: and(
      eq(caregiverEmailInvitations.patientId, input.patientId),
      eq(caregiverEmailInvitations.email, input.email),
    ),
  });
  if (existing?.status === "pending" && existing.expiresAt > now)
    throw new Error("already-invited");
  const id = existing?.id ?? crypto.randomUUID();
  await db
    .insert(caregiverEmailInvitations)
    .values({
      id,
      patientId: input.patientId,
      email: input.email,
      relationship: input.relationship,
      invitedBy: input.invitedBy,
      invitedAt: now,
      expiresAt: new Date(now.getTime() + TTL),
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        caregiverEmailInvitations.patientId,
        caregiverEmailInvitations.email,
      ],
      set: {
        status: "pending",
        invitedAt: now,
        expiresAt: new Date(now.getTime() + TTL),
        updatedAt: now,
      },
    });
  return { relationshipId: id, isNewCaregiver: true };
}
export async function emailInvitationView(
  id: string,
): Promise<CaregiverRelationshipWithUsers | null> {
  const row = await db.query.caregiverEmailInvitations.findFirst({
    where: eq(caregiverEmailInvitations.id, id),
  });
  if (!row) return null;
  const patient = await db.query.user.findFirst({
    where: eq(user.id, row.patientId),
  });
  if (!patient) return null;
  return {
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
    patient: { id: patient.id, name: patient.name, email: patient.email },
    caregiver: {
      id: `invitation:${row.id}`,
      name: row.email,
      email: row.email,
      image: null,
    },
  };
}
export async function listEmailInvitations(patientId: string) {
  const rows = await db.query.caregiverEmailInvitations.findMany({
    where: eq(caregiverEmailInvitations.patientId, patientId),
  });
  const views = await Promise.all(
    rows.map((row) => emailInvitationView(row.id)),
  );
  return views.filter(
    (view): view is CaregiverRelationshipWithUsers => view !== null,
  );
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
  await db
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
    .where(eq(caregiverEmailInvitations.id, id));
  return true;
}
