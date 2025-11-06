import { and, eq } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import { careTeamMembers } from "~/lib/database/schema";

type CareTeamMemberRecord = typeof careTeamMembers.$inferSelect;

export type ShareRoomRole = "caregiver" | "researcher" | "support";

export type ShareRoomMember = {
  id: string;
  email: string;
  name: string | null;
  relationship: string | null;
  role: ShareRoomRole;
  status: "invited" | "active" | "revoked";
  invitedAt: string;
  respondedAt: string | null;
  revokedAt: string | null;
};

export type ShareRoom = {
  id: ShareRoomRole;
  label: string;
  description: string;
  members: ShareRoomMember[];
};

const ROOM_METADATA: Record<
  ShareRoomRole,
  { label: string; description: string }
> = {
  caregiver: {
    label: "Support team room",
    description: "Secure space for family members and friends supporting you.",
  },
  support: {
    label: "Care staff room",
    description:
      "Invite medical professionals or support staff for care coordination.",
  },
  researcher: {
    label: "Research room",
    description:
      "Grant limited access to research analysts for data sharing programs.",
  },
};

export async function getShareRooms(patientId: string): Promise<ShareRoom[]> {
  const members = await db.query.careTeamMembers.findMany({
    where: eq(careTeamMembers.patientId, patientId),
    orderBy: (row, { desc }) => [desc(row.invitedAt)],
  });

  const rooms: ShareRoom[] = Object.entries(ROOM_METADATA).map(
    ([roomId, meta]) => ({
      id: roomId as ShareRoomRole,
      label: meta.label,
      description: meta.description,
      members: [],
    }),
  );

  const roomMap = new Map<ShareRoomRole, ShareRoom>(
    rooms.map((room) => [room.id, room]),
  );

  for (const member of members) {
    const role = member.role as ShareRoomRole;
    const room = roomMap.get(role);
    if (!room) continue;
    room.members.push(normalizeMember(member));
  }

  return rooms;
}

export type InviteShareRoomMemberInput = {
  patientId: string;
  actorId: string;
  email: string;
  name?: string;
  relationship?: string;
  role: ShareRoomRole;
};

export async function inviteShareRoomMember({
  patientId,
  actorId,
  email,
  name,
  relationship,
  role,
}: InviteShareRoomMemberInput) {
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedEmail) {
    throw new Error("Email is required.");
  }

  const existing = await db.query.careTeamMembers.findFirst({
    where: and(
      eq(careTeamMembers.patientId, patientId),
      eq(careTeamMembers.memberEmail, trimmedEmail),
    ),
  });

  const now = new Date();

  if (existing) {
    if (existing.status === "revoked") {
      await db
        .update(careTeamMembers)
        .set({
          status: "invited",
          role,
          invitedAt: now,
          invitedBy: actorId,
          revokedAt: null,
          respondedAt: null,
          updatedAt: now,
        })
        .where(eq(careTeamMembers.id, existing.id));
      return existing.id;
    }
    throw new Error("That email already has access to a share room.");
  }

  const id = crypto.randomUUID();
  await db.insert(careTeamMembers).values({
    id,
    patientId,
    memberEmail: trimmedEmail,
    memberName: name?.trim() ?? null,
    relationship: relationship?.trim() ?? null,
    role,
    status: "invited",
    invitedBy: actorId,
    invitedAt: now,
    respondedAt: null,
    revokedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  return id;
}

export async function updateShareRoomMemberStatus({
  memberId,
  status,
}: {
  memberId: string;
  status: "active" | "revoked";
}) {
  const now = new Date();
  await db
    .update(careTeamMembers)
    .set({
      status,
      respondedAt: status === "active" ? now : null,
      revokedAt: status === "revoked" ? now : null,
      updatedAt: now,
    })
    .where(eq(careTeamMembers.id, memberId));
}

function normalizeMember(member: CareTeamMemberRecord): ShareRoomMember {
  return {
    id: member.id,
    email: member.memberEmail,
    name: member.memberName ?? null,
    relationship: member.relationship ?? null,
    role: member.role as ShareRoomRole,
    status: member.status as ShareRoomMember["status"],
    invitedAt: toIsoString(member.invitedAt) ?? new Date().toISOString(),
    respondedAt: toIsoString(member.respondedAt),
    revokedAt: toIsoString(member.revokedAt),
  };
}

function toIsoString(value: Date | number | null | undefined): string | null {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") {
    const millis = value < 1_000_000_000_000 ? value * 1000 : value;
    return new Date(millis).toISOString();
  }
  return null;
}
