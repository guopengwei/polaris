import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { careTeamMembers, user } from "~/lib/database/schema";
import {
  getShareRooms,
  inviteShareRoomMember,
  updateShareRoomMemberStatus,
} from "~/lib/services/share-rooms.server";

import { createTestContext } from "./utils/test-env";

describe("share rooms service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext();
  });

  afterAll(() => {
    context.dispose();
  });

  beforeEach(async () => {
    const { db } = context;
    await db.delete(careTeamMembers).run();
    await db.delete(user).run();
  });

  async function seedUser() {
    const { db } = context;
    const id = randomUUID();
    const now = new Date();
    await db.insert(user).values({
      id,
      email: `${id}@example.com`,
      name: "Test User",
      emailVerified: true,
      image: null,
      role: "user",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });
    return id;
  }

  it("returns rooms grouped by role", async () => {
    const { db } = context;
    const patientId = await seedUser();
    const now = new Date();

    await db.insert(careTeamMembers).values([
      {
        id: randomUUID(),
        patientId,
        memberEmail: "caregiver@example.com",
        memberName: "Caregiver",
        relationship: "Sister",
        role: "caregiver",
        status: "active",
        invitedBy: patientId,
        invitedAt: now,
        respondedAt: now,
        revokedAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: randomUUID(),
        patientId,
        memberEmail: "clinician@example.com",
        memberName: "Dr. Lee",
        relationship: "Oncologist",
        role: "clinician",
        status: "invited",
        invitedBy: patientId,
        invitedAt: now,
        respondedAt: null,
        revokedAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    const rooms = await getShareRooms(patientId);
    const caregiverRoom = rooms.find((room) => room.id === "caregiver");
    const clinicianRoom = rooms.find((room) => room.id === "clinician");

    expect(caregiverRoom?.members).toHaveLength(1);
    expect(clinicianRoom?.members).toHaveLength(1);
  });

  it("invites new members and reactivates revoked ones", async () => {
    const { db } = context;
    const patientId = await seedUser();
    const actorId = patientId;

    const memberId = await inviteShareRoomMember({
      patientId,
      actorId,
      email: "care@example.com",
      role: "caregiver",
    });

    const inserted = await db.query.careTeamMembers.findFirst({
      where: (fields, { eq }) => eq(fields.id, memberId),
    });
    expect(inserted?.status).toBe("invited");

    await updateShareRoomMemberStatus({ memberId, status: "revoked" });
    await inviteShareRoomMember({
      patientId,
      actorId,
      email: "care@example.com",
      role: "caregiver",
    });

    const revived = await db.query.careTeamMembers.findFirst({
      where: (fields, { eq }) => eq(fields.id, memberId),
    });
    expect(revived?.status).toBe("invited");
  });

  it("updates member status fields", async () => {
    const { db } = context;
    const patientId = await seedUser();
    const actorId = patientId;

    const memberId = await inviteShareRoomMember({
      patientId,
      actorId,
      email: "room@example.com",
      role: "clinician",
    });

    await updateShareRoomMemberStatus({ memberId, status: "active" });
    const activeRecord = await db.query.careTeamMembers.findFirst({
      where: (fields, { eq }) => eq(fields.id, memberId),
    });
    expect(activeRecord?.status).toBe("active");
    expect(activeRecord?.respondedAt).not.toBeNull();

    await updateShareRoomMemberStatus({ memberId, status: "revoked" });
    const revokedRecord = await db.query.careTeamMembers.findFirst({
      where: (fields, { eq }) => eq(fields.id, memberId),
    });
    expect(revokedRecord?.status).toBe("revoked");
    expect(revokedRecord?.revokedAt).not.toBeNull();
  });
});
