import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { CAREGIVER_ROLE_VALUES } from "~/lib/constants/roles";
import { patientCaregivers, user } from "~/lib/database/schema";
import {
  acceptInvitation,
  getCaregiverPatients,
  getPatientCaregivers,
  getRelationship,
  hasCaregiverAccess,
  hasCaregiverCapability,
  inviteCaregiver,
  revokeAccess,
  updateCaregiverAccessLevel,
} from "~/lib/services/caregiver-access.server";
import { loader as listCaregivers } from "~/routes/api/caregivers";
import { createTestContext } from "./utils/test-env";

const currentUser = vi.hoisted(() => ({ id: "", role: "patient" }));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(async () => ({ user: currentUser })),
}));

describe("caregiver access service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext({ maxBoundParameters: 100 });
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    const { db } = context;
    await db.delete(patientCaregivers).run();
    await db.delete(user).run();
  });

  afterEach(() => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  async function seedPatient() {
    const { db } = context;
    const patientId = randomUUID();

    await db.insert(user).values({
      id: patientId,
      email: "patient@example.com",
      name: "Test Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return patientId;
  }

  async function seedCaregiver() {
    const { db } = context;
    const caregiverId = randomUUID();

    await db.insert(user).values({
      id: caregiverId,
      email: "caregiver@example.com",
      name: "Test Caregiver",
      emailVerified: true,
      image: null,
      role: DEFAULT_CAREGIVER_ROLE,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return caregiverId;
  }

  async function seedProxyPatient(caregiverId: string, banned = false) {
    const { db } = context;
    const patientId = randomUUID();

    await db.insert(user).values({
      id: patientId,
      email: `proxy-${patientId}@proxy.polaris.internal`,
      name: "Proxy Patient",
      emailVerified: false,
      image: null,
      role: "patient",
      isProxy: true,
      proxyOwnerId: caregiverId,
      banned,
      banReason: null,
      banExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return patientId;
  }

  it("invites a caregiver and creates pending relationship", async () => {
    const patientId = await seedPatient();
    const _caregiverId = await seedCaregiver();

    const result = await inviteCaregiver({
      patientId,
      caregiverEmail: "caregiver@example.com",
      relationship: "Spouse",
      invitedBy: patientId,
    });

    expect(result.relationshipId).toBeTruthy();
    expect(result.isNewCaregiver).toBe(false);

    const relationships = await getPatientCaregivers(patientId);
    expect(relationships).toHaveLength(1);
    expect(relationships[0]?.status).toBe("pending");
    expect(relationships[0]?.relationship).toBe("Spouse");
  });

  it("stores an invitation without reserving an authentication identity", async () => {
    const patientId = await seedPatient();

    const result = await inviteCaregiver({
      patientId,
      caregiverEmail: "newcaregiver@example.com",
      relationship: "Friend",
      invitedBy: patientId,
    });

    expect(result.isNewCaregiver).toBe(true);

    const { db } = context;
    const newUser = await db.query.user.findFirst({
      where: (user, { eq }) => eq(user.email, "newcaregiver@example.com"),
    });

    expect(newUser).toBeUndefined();
    const invitations = await getPatientCaregivers(patientId);
    expect(invitations[0]?.caregiver.email).toBe("newcaregiver@example.com");
  });

  it("lists registered and email invitations in two reads regardless of panel size", async () => {
    const patientId = await seedPatient();
    currentUser.id = patientId;
    const now = new Date();
    const prepare = vi.spyOn(context.env.DB, "prepare");
    const request = new Request("https://polaris.test/api/caregivers");
    try {
      for (let index = 1; index <= 101; index++) {
        const caregiverId = `helper-${index}`;
        await context.db.insert(user).values({
          id: caregiverId,
          email: `${caregiverId}@example.test`,
          name: caregiverId,
          emailVerified: true,
          role: DEFAULT_CAREGIVER_ROLE,
          createdAt: now,
          updatedAt: now,
        });
        await context.db.insert(patientCaregivers).values({
          id: `link-${index}`,
          patientId,
          caregiverId,
          status: "accepted",
          invitedAt: now,
          acceptedAt: now,
          createdAt: now,
          updatedAt: now,
        });
        if (index !== 1 && index !== 101) continue;
        const invitation = await inviteCaregiver({
          patientId,
          caregiverEmail: `guest-${index}@example.test`,
          invitedBy: patientId,
        });
        const expected = await getRelationship(invitation.relationshipId);
        expect(expected?.patient.id).toBe(patientId);
        prepare.mockClear();
        const response = await listCaregivers({ request } as never);
        expect(prepare).toHaveBeenCalledTimes(2);
        expect(response.data.caregivers).toHaveLength(
          index + (index === 1 ? 1 : 2),
        );
        expect(response.data.caregivers).toContainEqual(expected);
        expect(response.data.caregivers).toContainEqual(
          expect.objectContaining({
            patientId,
            caregiver: expect.objectContaining({
              id: caregiverId,
              name: caregiverId,
            }),
          }),
        );
      }
    } finally {
      prepare.mockRestore();
    }
  });

  it("keeps the invitation identity and new relationship when renewing an email invitation", async () => {
    const patientId = await seedPatient();
    const request = {
      patientId,
      caregiverEmail: "guest@example.test",
      invitedBy: patientId,
    };
    const { relationshipId } = await inviteCaregiver({
      ...request,
      relationship: "Friend",
    });
    await expect(inviteCaregiver(request)).rejects.toThrow("already-invited");
    await revokeAccess({ relationshipId, actorId: patientId });
    const renewed = await inviteCaregiver({
      ...request,
      relationship: "Sibling",
    });
    expect(renewed.relationshipId).toBe(relationshipId);
    expect(await getRelationship(relationshipId)).toMatchObject({
      relationship: "Sibling",
      status: "pending",
      accessLevel: "view",
      revokedAt: null,
    });
  });

  it("allows caregiver to accept invitation", async () => {
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();

    const { relationshipId } = await inviteCaregiver({
      patientId,
      caregiverEmail: "caregiver@example.com",
      relationship: "Family",
      invitedBy: patientId,
    });

    await acceptInvitation({
      relationshipId,
      caregiverId,
    });

    const relationships = await getPatientCaregivers(patientId);
    expect(relationships[0]?.status).toBe("accepted");
    expect(relationships[0]?.acceptedAt).toBeTruthy();
  });

  it("does not allow expired invitations to be accepted", async () => {
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();

    const { relationshipId } = await inviteCaregiver({
      patientId,
      caregiverEmail: "caregiver@example.com",
      invitedBy: patientId,
    });

    await context.db
      .update(patientCaregivers)
      .set({
        invitationExpiresAt: new Date(Date.now() - 60_000),
        updatedAt: new Date(),
      })
      .where(eq(patientCaregivers.id, relationshipId));

    await expect(
      acceptInvitation({
        relationshipId,
        caregiverId,
      }),
    ).rejects.toThrow("invitation-expired");

    const relationship = await context.db.query.patientCaregivers.findFirst({
      where: (table, { eq: isEqual }) => isEqual(table.id, relationshipId),
    });

    expect(relationship?.status).toBe("pending");
    expect(relationship?.acceptedAt).toBeNull();
  });

  it("reissues expired pending invitations instead of rejecting them as duplicates", async () => {
    const patientId = await seedPatient();
    await seedCaregiver();

    const firstInvite = await inviteCaregiver({
      patientId,
      caregiverEmail: "caregiver@example.com",
      relationship: "Friend",
      invitedBy: patientId,
    });

    await context.db
      .update(patientCaregivers)
      .set({
        invitationExpiresAt: new Date(Date.now() - 60_000),
        updatedAt: new Date(),
      })
      .where(eq(patientCaregivers.id, firstInvite.relationshipId));

    const secondInvite = await inviteCaregiver({
      patientId,
      caregiverEmail: "caregiver@example.com",
      relationship: "Sibling",
      invitedBy: patientId,
    });

    expect(secondInvite.relationshipId).toBe(firstInvite.relationshipId);

    const relationship = await context.db.query.patientCaregivers.findFirst({
      where: (table, { eq: isEqual }) =>
        isEqual(table.id, firstInvite.relationshipId),
    });

    expect(relationship?.status).toBe("pending");
    expect(relationship?.relationship).toBe("Sibling");
    expect(
      (relationship?.invitationExpiresAt?.getTime() ?? 0) > Date.now(),
    ).toBe(true);
  });

  it("verifies caregiver has access after acceptance", async () => {
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();

    const { relationshipId } = await inviteCaregiver({
      patientId,
      caregiverEmail: "caregiver@example.com",
      invitedBy: patientId,
    });

    // Before acceptance
    const beforeAccess = await hasCaregiverAccess({
      caregiverId,
      patientId,
    });
    expect(beforeAccess).toBe(false);

    // After acceptance
    await acceptInvitation({ relationshipId, caregiverId });

    const afterAccess = await hasCaregiverAccess({
      caregiverId,
      patientId,
    });
    expect(afterAccess).toBe(true);
  });

  it("distinguishes caregiver view access from edit capability", async () => {
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();

    const { relationshipId } = await inviteCaregiver({
      patientId,
      caregiverEmail: "caregiver@example.com",
      invitedBy: patientId,
    });

    await acceptInvitation({ relationshipId, caregiverId });

    const hasViewCapability = await hasCaregiverCapability({
      patientId,
      caregiverId,
      requiredAccessLevel: "view",
    });
    const hasEditCapability = await hasCaregiverCapability({
      patientId,
      caregiverId,
      requiredAccessLevel: "edit",
    });

    expect(hasViewCapability).toBe(true);
    expect(hasEditCapability).toBe(false);
  });

  it("revokes caregiver access", async () => {
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();

    const { relationshipId } = await inviteCaregiver({
      patientId,
      caregiverEmail: "caregiver@example.com",
      invitedBy: patientId,
    });

    await acceptInvitation({ relationshipId, caregiverId });

    // Revoke access
    await revokeAccess({
      relationshipId,
      actorId: patientId,
    });

    const access = await hasCaregiverAccess({
      caregiverId,
      patientId,
    });
    expect(access).toBe(false);

    const relationships = await getPatientCaregivers(patientId);
    expect(relationships[0]?.status).toBe("revoked");
    expect(relationships[0]?.revokedAt).toBeTruthy();
  });

  it("lists all patients for a caregiver", async () => {
    const patient1Id = await seedPatient();
    const caregiverId = await seedCaregiver();

    // Create second patient
    const { db } = context;
    const patient2Id = randomUUID();
    await db.insert(user).values({
      id: patient2Id,
      email: "patient2@example.com",
      name: "Test Patient 2",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Invite caregiver to both patients
    const { relationshipId: rel1 } = await inviteCaregiver({
      patientId: patient1Id,
      caregiverEmail: "caregiver@example.com",
      invitedBy: patient1Id,
    });

    const { relationshipId: rel2 } = await inviteCaregiver({
      patientId: patient2Id,
      caregiverEmail: "caregiver@example.com",
      invitedBy: patient2Id,
    });

    // Accept both
    await acceptInvitation({ relationshipId: rel1, caregiverId });
    await acceptInvitation({ relationshipId: rel2, caregiverId });

    const patients = await getCaregiverPatients(caregiverId);
    expect(patients).toHaveLength(2);
    expect(patients.every((p) => p.status === "accepted")).toBe(true);
  });

  it("keeps an unconfirmed authoritative Manage role effectively View", async () => {
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();

    await context.db.insert(patientCaregivers).values({
      id: randomUUID(),
      patientId,
      caregiverId,
      status: "accepted",
      role: "manage",
      accessLevel: "view",
      invitedAt: new Date(),
      acceptedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const patientCaregiversList = await getPatientCaregivers(patientId);
    const caregiverPatients = await getCaregiverPatients(caregiverId);

    expect(patientCaregiversList[0]?.accessLevel).toBe("view");
    expect(caregiverPatients[0]?.accessLevel).toBe("view");
  });

  it("updates both the legacy and authoritative permission fields", async () => {
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();

    const relationshipId = randomUUID();
    await context.db.insert(patientCaregivers).values({
      id: relationshipId,
      patientId,
      caregiverId,
      status: "accepted",
      role: "view",
      accessLevel: "view",
      invitedAt: new Date(),
      acceptedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await updateCaregiverAccessLevel({
      relationshipId,
      actorId: patientId,
      accessLevel: "edit",
    });

    const relationship = await context.db.query.patientCaregivers.findFirst({
      where: (table, { eq }) => eq(table.id, relationshipId),
    });

    expect(relationship?.accessLevel).toBe("edit");
    expect(relationship?.role).toBe("manage");
    expect(relationship?.manageConfirmedAt).toBeInstanceOf(Date);
    expect(relationship?.manageConfirmedBy).toBe(patientId);

    await updateCaregiverAccessLevel({
      relationshipId,
      actorId: patientId,
      accessLevel: "view",
    });
    const downgraded = await context.db.query.patientCaregivers.findFirst({
      where: (table, { eq }) => eq(table.id, relationshipId),
    });
    expect(downgraded?.manageConfirmedAt).toBeNull();
    expect(downgraded?.manageConfirmedBy).toBeNull();
  });

  it("prevents duplicate invitations", async () => {
    const patientId = await seedPatient();
    await seedCaregiver();

    await inviteCaregiver({
      patientId,
      caregiverEmail: "caregiver@example.com",
      invitedBy: patientId,
    });

    // Second invitation should throw
    await expect(
      inviteCaregiver({
        patientId,
        caregiverEmail: "caregiver@example.com",
        invitedBy: patientId,
      }),
    ).rejects.toThrow();
  });

  it("filters out revoked relationships from active list", async () => {
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();

    const { relationshipId } = await inviteCaregiver({
      patientId,
      caregiverEmail: "caregiver@example.com",
      invitedBy: patientId,
    });

    await acceptInvitation({ relationshipId, caregiverId });
    await revokeAccess({ relationshipId, actorId: patientId });

    const access = await hasCaregiverAccess({
      caregiverId,
      patientId,
    });

    expect(access).toBe(false);
  });

  it("grants caregiver access to owned active proxy patients", async () => {
    const caregiverId = await seedCaregiver();
    const proxyPatientId = await seedProxyPatient(caregiverId);

    const access = await hasCaregiverAccess({
      caregiverId,
      patientId: proxyPatientId,
    });

    expect(access).toBe(true);
  });

  it("does not grant caregiver access to banned proxy patients", async () => {
    const caregiverId = await seedCaregiver();
    const proxyPatientId = await seedProxyPatient(caregiverId, true);

    const access = await hasCaregiverAccess({
      caregiverId,
      patientId: proxyPatientId,
    });

    expect(access).toBe(false);
  });
});
const DEFAULT_CAREGIVER_ROLE = CAREGIVER_ROLE_VALUES[0];
