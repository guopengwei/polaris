import { and, eq, gt, isNull, lte, or } from "drizzle-orm";
import { mapCaregiverAccessLevelToRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { patientCaregivers as grants } from "~/lib/database/schema";

type Grant = typeof grants.$inferSelect;

export function revokedGrant(now: Date) {
  return {
    status: "revoked",
    role: "view",
    accessLevel: "view",
    revokedAt: now,
    manageConfirmedBy: null,
    manageConfirmedAt: null,
    updatedAt: now,
  } as const;
}

// Never resurrect an old row: messages, decisions and invitation links belong to its ID.
export async function createCaregiverGrant(input: {
  patientId: string;
  caregiverId: string;
  invitedBy: string;
  relationship: string | null;
  status?: Grant["status"];
  accessLevel?: Grant["accessLevel"];
  duplicateError: string;
}) {
  const now = new Date();
  const pair = and(
    eq(grants.patientId, input.patientId),
    eq(grants.caregiverId, input.caregiverId),
  );
  const previous = await db.query.patientCaregivers.findFirst({
    where: pair,
    orderBy: (g, { desc, asc }) => [
      asc(g.deletedAt),
      asc(g.revokedAt),
      desc(g.createdAt),
    ],
  });
  if (previous && !previous.deletedAt && previous.status !== "revoked") {
    const [ended] = await db
      .update(grants)
      .set({ ...revokedGrant(now), deletedAt: now })
      .where(
        and(
          eq(grants.id, previous.id),
          pair,
          eq(grants.status, "pending"),
          isNull(grants.deletedAt),
          lte(grants.invitationExpiresAt, now),
        ),
      )
      .returning({ id: grants.id });
    if (!ended) throw new Error(input.duplicateError);
  }
  const id = crypto.randomUUID();
  const status = previous ? "pending" : (input.status ?? "pending");
  const accessLevel =
    previous || status === "revoked" ? "view" : (input.accessLevel ?? "view");
  const [created] = await db
    .insert(grants)
    .values({
      id,
      patientId: input.patientId,
      caregiverId: input.caregiverId,
      relationship: input.relationship,
      invitedBy: input.invitedBy,
      invitedAt: now,
      createdAt: now,
      updatedAt: now,
      status,
      accessLevel,
      role: mapCaregiverAccessLevelToRole(accessLevel),
      invitationExpiresAt:
        status === "pending" ? new Date(now.getTime() + 14 * 86400000) : null,
      acceptedAt: status === "accepted" ? now : null,
      revokedAt: status === "revoked" ? now : null,
    })
    .onConflictDoNothing()
    .returning({ id: grants.id });
  if (!created) throw new Error(input.duplicateError);
  return created.id;
}

export async function changeAdminGrant(
  grant: Grant,
  input: {
    grantRevision: number;
    status?: Grant["status"];
    accessLevel?: Grant["accessLevel"];
    relationship?: string | null;
  },
  error: string,
) {
  const now = new Date();
  if (
    grant.deletedAt ||
    grant.revokedAt ||
    grant.status === "revoked" ||
    (input.status === "pending" && grant.status !== "pending")
  )
    throw new Error(error);
  const accepting = input.status === "accepted" && grant.status === "pending";
  const [changed] = await db
    .update(grants)
    .set({
      updatedAt: now,
      ...(input.relationship !== undefined
        ? { relationship: input.relationship?.trim() || null }
        : {}),
      ...(input.accessLevel &&
      mapCaregiverAccessLevelToRole(input.accessLevel) !== grant.role
        ? {
            accessLevel: input.accessLevel,
            role: mapCaregiverAccessLevelToRole(input.accessLevel),
            manageConfirmedAt: null,
            manageConfirmedBy: null,
          }
        : {}),
      ...(accepting
        ? {
            status: "accepted" as const,
            acceptedAt: now,
            invitationExpiresAt: null,
          }
        : {}),
      ...(input.status === "revoked" ? revokedGrant(now) : {}),
    })
    .where(
      and(
        eq(grants.id, grant.id),
        eq(grants.patientId, grant.patientId),
        eq(grants.caregiverId, grant.caregiverId),
        eq(grants.status, grant.status),
        eq(grants.grantRevision, input.grantRevision),
        isNull(grants.revokedAt),
        isNull(grants.deletedAt),
        accepting
          ? or(
              isNull(grants.invitationExpiresAt),
              gt(grants.invitationExpiresAt, now),
            )
          : undefined,
      ),
    )
    .returning({ id: grants.id });
  if (!changed) throw new Error(error);
}

export async function removeAdminGrant(grant: Grant, error: string) {
  const now = new Date();
  const [removed] = await db
    .update(grants)
    .set({ ...revokedGrant(now), deletedAt: now })
    .where(
      and(
        eq(grants.id, grant.id),
        eq(grants.patientId, grant.patientId),
        eq(grants.caregiverId, grant.caregiverId),
        isNull(grants.deletedAt),
      ),
    )
    .returning({ id: grants.id });
  if (!removed) throw new Error(error);
}

export function adminGrantAccess(
  grant: Pick<
    Grant,
    | "status"
    | "role"
    | "manageConfirmedBy"
    | "manageConfirmedAt"
    | "patientId"
    | "revokedAt"
    | "grantRevision"
  >,
) {
  const requestedAccessLevel = grant.role === "manage" ? "edit" : "view";
  const confirmed =
    grant.status === "accepted" &&
    !grant.revokedAt &&
    grant.role === "manage" &&
    grant.manageConfirmedAt !== null &&
    grant.manageConfirmedBy === grant.patientId;
  return {
    grantRevision: grant.grantRevision,
    requestedAccessLevel,
    accessLevel: confirmed ? "edit" : "view",
  } as const;
}
