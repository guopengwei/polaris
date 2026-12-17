import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { sendEmailMessage } from "@workers/shared/email";
import { and, eq } from "drizzle-orm";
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
import {
  emailNotifications,
  patientCaregivers,
  user,
} from "~/lib/database/schema";
import { updateCaregiverConnection } from "~/lib/services/admin-caregivers.server";
import { removeSupportConnection } from "~/lib/services/admin-patients.server";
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
import { notifyPendingInvitation } from "~/lib/services/caregiver-notifications.server";
import { emailSubmissionFence } from "~/lib/services/email-submission-fence.server";
import {
  approveSupportManageAccess,
  denySupportManageAccess,
  getManageAccessRequests,
  requestSupportAccessElevation,
} from "~/lib/services/support-patient-access.server";
import { loader as listCaregivers } from "~/routes/api/caregivers";
import { createTestContext } from "./utils/test-env";

vi.mock("@workers/shared/email", () => ({ sendEmailMessage: vi.fn() }));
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
    context.env.APP_BASE_URL = "https://clinic.example.test";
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

  it("stores real invitation IDs with NULL unbound principals and reports provider outcomes", async () => {
    const patientId = await seedPatient();
    const { relationshipId } = await inviteCaregiver({
      patientId,
      caregiverEmail: "guest@example.com",
      invitedBy: patientId,
    });
    vi.mocked(sendEmailMessage).mockResolvedValueOnce("test-provider-id");
    expect(
      await notifyPendingInvitation(relationshipId, patientId, context.env),
    ).toBe("sent");
    const row = await context.db.query.emailNotifications.findFirst();
    expect(row?.recipientUserId).toBeNull();
    expect(JSON.parse(row?.data ?? "{}").relationshipId).toBe(relationshipId);
    vi.mocked(sendEmailMessage).mockRejectedValueOnce(
      new Error("service unavailable"),
    );
    expect(
      await notifyPendingInvitation(
        relationshipId,
        patientId,
        context.env,
        true,
      ),
    ).toBe("failed");
  });

  it("routes initial and resent notices to the configured caregiver inbox without accepting a grant", async () => {
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();
    const { relationshipId } = await inviteCaregiver({
      patientId,
      caregiverEmail: "caregiver@example.com",
      invitedBy: patientId,
    });
    for (const resend of [false, true]) {
      vi.mocked(sendEmailMessage).mockResolvedValueOnce("test-provider-id");
      expect(
        await notifyPendingInvitation(
          relationshipId,
          patientId,
          context.env,
          resend,
        ),
      ).toBe("sent");
    }
    const notices = await context.db.query.emailNotifications.findMany({
      where: (n, ops) => ops.eq(n.recipientUserId, caregiverId),
    });
    expect(notices).toHaveLength(2);
    for (const notice of notices) {
      const payload = JSON.parse(notice.data ?? "{}");
      expect(payload.acceptInvitationUrl).toBe(
        "https://clinic.example.test/dashboard/support/patients",
      );
      expect(payload.patientEmail).toBeUndefined();
    }
    expect((await getRelationship(relationshipId))?.status).toBe("pending");
    await acceptInvitation({ relationshipId, caregiverId });
    expect((await getRelationship(relationshipId))?.status).toBe("accepted");
  });
  async function activeGrant() {
    const patientId = await seedPatient();
    const caregiverId = await seedCaregiver();
    const { relationshipId } = await inviteCaregiver({
      patientId,
      caregiverEmail: "caregiver@example.com",
      invitedBy: patientId,
    });
    await acceptInvitation({ relationshipId, caregiverId });
    return { relationshipId, caregiverId, patientId, actorId: patientId };
  }

  it("starts a fresh pending View grant after removal without carrying over Manage", async () => {
    const grant = await activeGrant();
    await updateCaregiverAccessLevel({ ...grant, accessLevel: "edit" });
    await removeSupportConnection(grant);
    const next = await inviteCaregiver({
      patientId: grant.patientId,
      invitedBy: grant.patientId,
      caregiverEmail: "caregiver@example.com",
    });
    expect(next.relationshipId).not.toBe(grant.relationshipId);
    expect(await getPatientCaregivers(grant.patientId)).toMatchObject([
      {
        id: next.relationshipId,
        permissionRole: "view",
        status: "pending",
        manageConfirmedBy: null,
      },
    ]);
    await acceptInvitation({ ...grant, relationshipId: next.relationshipId });
    expect(await hasCaregiverAccess(grant)).toBe(true);
    expect(
      await hasCaregiverCapability({ ...grant, requiredAccessLevel: "edit" }),
    ).toBe(false);
    await revokeAccess({ ...grant, relationshipId: next.relationshipId });
    expect(await hasCaregiverAccess(grant)).toBe(false);
  });

  it("omits a former grant and only projects minimal contact data on a fresh invitation", async () => {
    const grant = await activeGrant();
    const updatedEmail = "updated-patient@example.test";
    expect(await getCaregiverPatients(grant.caregiverId)).toHaveLength(1);
    await revokeAccess(grant);
    await context.db
      .update(user)
      .set({ email: updatedEmail })
      .where(eq(user.id, grant.patientId));
    expect(await getCaregiverPatients(grant.caregiverId)).toEqual([]);
    const next = await inviteCaregiver({
      patientId: grant.patientId,
      invitedBy: grant.patientId,
      caregiverEmail: "caregiver@example.com",
    });
    expect(await getCaregiverPatients(grant.caregiverId)).toMatchObject([
      {
        id: next.relationshipId,
        status: "pending",
        patient: { name: "Test Patient" },
      },
    ]);
    expect(
      JSON.stringify(await getCaregiverPatients(grant.caregiverId)),
    ).not.toContain(updatedEmail);
    await context.db
      .update(patientCaregivers)
      .set({ invitationExpiresAt: new Date(1) })
      .where(eq(patientCaregivers.id, next.relationshipId));
    expect(await getCaregiverPatients(grant.caregiverId)).toEqual([]);
  });

  it("consumes a pending Manage request when toggling permissions directly", async () => {
    const grant = await activeGrant();
    await requestSupportAccessElevation(grant);
    expect(await getManageAccessRequests(grant.patientId)).toHaveLength(1);
    await updateCaregiverAccessLevel({ ...grant, accessLevel: "edit" });
    await updateCaregiverAccessLevel({ ...grant, accessLevel: "view" });
    expect(await getManageAccessRequests(grant.patientId)).toHaveLength(0);
    expect(
      (await context.db.query.supportAuditEntries.findMany()).map(
        (a) => a.action,
      ),
    ).toEqual([
      "request_manage_access",
      "approve_manage_access",
      "deny_manage_access",
    ]);
    await requestSupportAccessElevation(grant);
    expect(await getManageAccessRequests(grant.patientId)).toHaveLength(1);
  });

  it("keeps Manage across metadata edits and asks the patient to confirm a genuine upgrade", async () => {
    const grant = await activeGrant();
    await updateCaregiverAccessLevel({ ...grant, accessLevel: "edit" });
    const current = await getPatientCaregivers(grant.patientId);
    const updated = await updateCaregiverConnection({
      ...grant,
      relationship: "Family",
      accessLevel: "edit",
      grantRevision: current[0]?.grantRevision ?? -1,
    });
    expect(updated).toMatchObject({
      relationship: "Family",
      accessLevel: "edit",
    });
    const down = await updateCaregiverConnection({
      ...grant,
      accessLevel: "view",
      grantRevision: updated.grantRevision,
    });
    const up = await updateCaregiverConnection({
      ...grant,
      accessLevel: "edit",
      grantRevision: down.grantRevision,
    });
    expect(up).toMatchObject({
      requestedAccessLevel: "edit",
      accessLevel: "view",
    });
    expect(await getManageAccessRequests(grant.patientId)).toMatchObject([
      { relationshipId: grant.relationshipId },
    ]);
  });

  it("fences a queued approval superseded by a newer denial while allowing the current decision", async () => {
    const grant = await activeGrant();
    const approvalId = await updateCaregiverAccessLevel({
      ...grant,
      accessLevel: "edit",
    });
    context.env.CAREGIVER_MANAGE_CAPABILITIES_V1 = "false";
    expect((await getPatientCaregivers(grant.patientId))[0]?.writes).toEqual({
      documents: true,
      messages: false,
      tasks: false,
    });
    context.env.CAREGIVER_MANAGE_CAPABILITIES_V1 = "true";
    expect((await getPatientCaregivers(grant.patientId))[0]?.writes).toEqual({
      documents: true,
      messages: true,
      tasks: true,
    });
    const denialId = await updateCaregiverAccessLevel({
      ...grant,
      accessLevel: "view",
    });
    const now = new Date();
    for (const [decisionId, decision] of [
      [approvalId, "approved"],
      [denialId, "denied"],
    ]) {
      const payload = {
        patientId: grant.patientId,
        relationshipId: grant.relationshipId,
        decisionId,
        decision,
      };
      const id = randomUUID();
      const [row] = await context.db
        .insert(emailNotifications)
        .values({
          id,
          recipientUserId: grant.caregiverId,
          to: "caregiver@example.com",
          subject: "Manage decision",
          template: "manage_access_request_decision",
          data: JSON.stringify(payload),
          createdAt: now,
          updatedAt: now,
        })
        .returning();
      if (!row) throw new Error("missing synthetic notification");
      const result = await context.db
        .select({ id: emailNotifications.id })
        .from(emailNotifications)
        .where(
          and(
            eq(emailNotifications.id, id),
            emailSubmissionFence(row, payload, now),
          ),
        );
      expect(result).toEqual(decision === "approved" ? [] : [{ id }]);
    }
  });

  it("records one decision per request and projects only the matching grant", async () => {
    const grant = await activeGrant();
    await requestSupportAccessElevation(grant);
    const [request] = await getManageAccessRequests(grant.patientId);
    const command = { ...grant, requestId: request?.id ?? "" };
    await denySupportManageAccess(command);
    await expect(approveSupportManageAccess(command)).rejects.toThrow(
      "manage-access-request-resolved",
    );
    expect(await getManageAccessRequests(grant.patientId)).toHaveLength(0);
    await requestSupportAccessElevation(grant);
    const [next] = await getManageAccessRequests(grant.patientId);
    await expect(approveSupportManageAccess(command)).rejects.toThrow(
      "manage-access-request-resolved",
    );
    await approveSupportManageAccess({ ...grant, requestId: next?.id ?? "" });
    expect(await context.db.query.patientCaregivers.findFirst()).toMatchObject({
      role: "manage",
      manageConfirmedBy: grant.patientId,
    });
    expect(await context.db.query.supportAuditEntries.findMany()).toHaveLength(
      4,
    );
  });

  it("rolls back a decision if its grant projection fails", async () => {
    const grant = await activeGrant();
    await requestSupportAccessElevation(grant);
    const [request] = await getManageAccessRequests(grant.patientId);
    await context.env.DB.exec(
      "CREATE TRIGGER simulated_projection_failure BEFORE UPDATE ON patient_caregivers BEGIN SELECT RAISE(ABORT,'simulated'); END;",
    );
    try {
      await expect(
        approveSupportManageAccess({ ...grant, requestId: request?.id ?? "" }),
      ).rejects.toThrow();
    } finally {
      await context.env.DB.exec("DROP TRIGGER simulated_projection_failure");
    }
    expect(await getManageAccessRequests(grant.patientId)).toHaveLength(1);
    expect(await context.db.query.supportAuditEntries.findMany()).toHaveLength(
      1,
    );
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

  it("replaces the revoked invitation ID and refreshes the relationship on renewal", async () => {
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
    expect(renewed.relationshipId).not.toBe(relationshipId);
    expect(await getRelationship(relationshipId)).toBeNull();
    expect(await getRelationship(renewed.relationshipId)).toMatchObject({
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

    expect(secondInvite.relationshipId).not.toBe(firstInvite.relationshipId);

    const relationship = await context.db.query.patientCaregivers.findFirst({
      where: (table, { eq: isEqual }) =>
        isEqual(table.id, secondInvite.relationshipId),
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
