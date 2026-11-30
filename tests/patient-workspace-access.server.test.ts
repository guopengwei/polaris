import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { patientCaregivers, user } from "~/lib/database/schema";
import { assertPatientCapability } from "~/lib/services/patient-access.server";
import {
  requirePatientWorkspaceCapability,
  resolvePatientWorkspaceAccess,
} from "~/lib/services/patient-workspace-access-request.server";
import { createTestContext } from "./utils/test-env";

const actorState = vi.hoisted(() => ({ id: "" }));

vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: vi.fn(async () => ({ user: { id: actorState.id } })),
}));

describe("patient workspace access", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext();
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    Object.assign(context.env, {
      CAREGIVER_MANAGE_CAPABILITIES_V1: "true",
      PROFESSIONAL_GRANTED_PATIENT_WORKFLOWS: "true",
    });
    await context.db.delete(patientCaregivers).run();
    await context.db.delete(user).run();
  });

  async function seedUser(
    role:
      | "patient"
      | "caregiver_support"
      | "caregiver_family_doctor"
      | "caregiver_oncologist"
      | "admin",
    options: {
      id?: string;
      isProfessional?: boolean;
      isProxy?: boolean;
      proxyOwnerId?: string | null;
    } = {},
  ) {
    const id = options.id ?? randomUUID();
    await context.db.insert(user).values({
      id,
      email: `${id}@example.com`,
      name: role,
      emailVerified: true,
      role,
      isProfessional: options.isProfessional ?? false,
      isProxy: options.isProxy ?? false,
      proxyOwnerId: options.proxyOwnerId ?? null,
      banned: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    return id;
  }

  async function seedRelationship({
    patientId,
    caregiverId,
    role,
    confirmed = false,
  }: {
    patientId: string;
    caregiverId: string;
    role: "view" | "manage";
    confirmed?: boolean;
  }) {
    await context.db.insert(patientCaregivers).values({
      id: randomUUID(),
      patientId,
      caregiverId,
      status: "accepted",
      role,
      accessLevel: role === "manage" ? "edit" : "view",
      manageConfirmedAt: confirmed ? new Date() : null,
      manageConfirmedBy: confirmed ? patientId : null,
      invitedAt: new Date(),
      acceptedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }

  const request = new Request("https://polaris.test/dashboard");

  it("gives a patient full self-service capabilities without advanced workflows", async () => {
    const patientId = await seedUser("patient");
    actorState.id = patientId;

    const access = await resolvePatientWorkspaceAccess(request, patientId);

    expect(access.effectiveAccess).toBe("owner");
    expect(access.capabilities["document.write"]).toBe(true);
    expect(access.capabilities["analysis.standard.run"]).toBe(true);
    expect(access.capabilities["analysis.advanced.run"]).toBe(false);
    expect(access.capabilities["research.consent"]).toBe(true);
    expect(access.billingOwner.userId).toBe(patientId);
  });

  it("keeps View caregivers read-only", async () => {
    const patientId = await seedUser("patient");
    const caregiverId = await seedUser("caregiver_support");
    await seedRelationship({ patientId, caregiverId, role: "view" });
    actorState.id = caregiverId;

    const access = await resolvePatientWorkspaceAccess(request, patientId);

    expect(access.effectiveAccess).toBe("view");
    expect(access.capabilities["document.read"]).toBe(true);
    expect(access.capabilities["document.write"]).toBe(false);
    expect(access.capabilities["message.write"]).toBe(false);
  });

  it("treats legacy Manage grants as View until patient confirmation", async () => {
    const patientId = await seedUser("patient");
    const caregiverId = await seedUser("caregiver_support");
    await seedRelationship({ patientId, caregiverId, role: "manage" });
    actorState.id = caregiverId;

    const access = await resolvePatientWorkspaceAccess(request, patientId);

    expect(access.confirmationState).toBe("pending");
    expect(access.effectiveAccess).toBe("view");
    expect(access.capabilities["task.write"]).toBe(false);
    expect(access.capabilities["review.resolve"]).toBe(false);
    expect(access.capabilities["analysis.recover"]).toBe(false);
  });

  it("activates confirmed Manage and charges work to the caregiver", async () => {
    const patientId = await seedUser("patient");
    const caregiverId = await seedUser("caregiver_support");
    await seedRelationship({
      patientId,
      caregiverId,
      role: "manage",
      confirmed: true,
    });
    actorState.id = caregiverId;

    const access = await resolvePatientWorkspaceAccess(request, patientId);

    expect(access.effectiveAccess).toBe("manage");
    expect(access.capabilities["task.write"]).toBe(true);
    expect(access.capabilities["review.resolve"]).toBe(true);
    expect(access.capabilities["analysis.recover"]).toBe(true);
    expect(access.capabilities["analysis.advanced.run"]).toBe(true);
    expect(access.capabilities["research.consent"]).toBe(false);
    expect(access.billingOwner).toEqual({
      userId: caregiverId,
      source: "initiating-actor",
    });
  });

  it("grants self-service recovery to confirmed Manage independently of the wider Manage rollout", async () => {
    const patientId = await seedUser("patient");
    const caregiverId = await seedUser("caregiver_support");
    await seedRelationship({
      patientId,
      caregiverId,
      role: "manage",
      confirmed: true,
    });
    actorState.id = caregiverId;
    context.env.CAREGIVER_MANAGE_CAPABILITIES_V1 = "false";
    const access = await resolvePatientWorkspaceAccess(request, patientId);
    expect(access.capabilities["review.resolve"]).toBe(true);
    expect(access.capabilities["analysis.recover"]).toBe(true);
    expect(access.capabilities["document.write"]).toBe(true);
    expect(access.capabilities["analysis.advanced.run"]).toBe(false);
    context.env.CAREGIVER_MANAGE_CAPABILITIES_V1 = "true";
  });

  it("allows professional reports only for verified clinical roles with Manage", async () => {
    const patientId = await seedUser("patient");
    const clinicianId = await seedUser("caregiver_oncologist", {
      isProfessional: true,
    });
    await seedRelationship({
      patientId,
      caregiverId: clinicianId,
      role: "manage",
      confirmed: true,
    });
    actorState.id = clinicianId;

    const access = await resolvePatientWorkspaceAccess(request, patientId);

    expect(access.actor.isProfessional).toBe(true);
    expect(access.capabilities["professional-report.run"]).toBe(true);
  });

  it("gives a proxy owner managed capabilities except messaging and consent", async () => {
    const caregiverId = await seedUser("caregiver_family_doctor", {
      isProfessional: true,
    });
    const patientId = await seedUser("patient", {
      isProxy: true,
      proxyOwnerId: caregiverId,
    });
    actorState.id = caregiverId;

    const access = await resolvePatientWorkspaceAccess(request, patientId);

    expect(access.actor.mode).toBe("proxy-owner");
    expect(access.capabilities["review.resolve"]).toBe(true);
    expect(access.capabilities["analysis.recover"]).toBe(true);
    expect(access.capabilities["document.write"]).toBe(true);
    expect(access.capabilities["message.read"]).toBe(false);
    expect(access.capabilities["research.consent"]).toBe(false);
    expect(access.capabilities["professional-report.run"]).toBe(true);
  });

  it("conceals an unrelated patient from the request adapter", async () => {
    const patientId = await seedUser("patient");
    actorState.id = await seedUser("caregiver_support");
    await expect(
      requirePatientWorkspaceCapability(request, patientId, "document.read"),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("denies the same unrelated actor at the service boundary", async () => {
    const patientId = await seedUser("patient");
    const caregiverId = await seedUser("caregiver_support");
    await expect(
      assertPatientCapability(caregiverId, patientId, "document.read"),
    ).rejects.toMatchObject({ init: { status: 403 } });
  });

  it("denies a mutation when the actor lacks its capability", async () => {
    const patientId = await seedUser("patient");
    const caregiverId = await seedUser("caregiver_support");
    await seedRelationship({ patientId, caregiverId, role: "view" });
    actorState.id = caregiverId;

    await expect(
      requirePatientWorkspaceCapability(request, patientId, "document.write"),
    ).rejects.toMatchObject({ status: 403 });
  });
});
