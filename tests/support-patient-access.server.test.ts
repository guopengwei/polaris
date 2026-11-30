import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from "vitest";
import {
  patientCaregivers,
  supportAuditEntries,
  user,
} from "~/lib/database/schema";
import { resolvePatientWorkspaceAccessForActor } from "~/lib/services/patient-workspace-access.server";
import { getSupportPatientAccessSummary } from "~/lib/services/support-patient-access.server";
import { createTestContext } from "./utils/test-env";

describe("support patient access service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext();
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
    await context.db.delete(supportAuditEntries).run();
    await context.db.delete(patientCaregivers).run();
    await context.db.delete(user).run();
  });

  afterEach(() => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  it("shows unconfirmed Manage as pending View access", async () => {
    const patientId = randomUUID();
    const caregiverId = randomUUID();

    await context.db.insert(user).values([
      {
        id: patientId,
        email: "patient2@example.com",
        name: "Patient Two",
        emailVerified: true,
        image: null,
        role: "patient",
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: caregiverId,
        email: "caregiver2@example.com",
        name: "Caregiver Two",
        emailVerified: true,
        image: null,
        role: "caregiver_support",
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    await context.db.insert(patientCaregivers).values({
      id: "rel-1",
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

    context.env.CAREGIVER_MANAGE_CAPABILITIES_V1 = "false";
    const project = async () =>
      getSupportPatientAccessSummary(
        await resolvePatientWorkspaceAccessForActor(caregiverId, patientId),
      );
    const summary = await project();

    expect(summary.viewer.caregiverAccess?.accessLevel).toBe("view");
    expect(summary.viewer.caregiverAccess?.confirmationState).toBe("pending");
    expect(summary.viewer.capabilities["document.write"]).toBe(false);
    await context.db
      .update(patientCaregivers)
      .set({ manageConfirmedAt: new Date(), manageConfirmedBy: patientId })
      .run();
    const { viewer } = await project();
    expect(viewer).toMatchObject({
      effectiveAccess: "view",
      caregiverAccess: {
        grantedRole: "manage",
        confirmationState: "confirmed",
      },
      capabilities: {
        "review.resolve": true,
        "document.write": true,
        "analysis.recover": true,
        "analysis.advanced.run": false,
      },
    });
  });
});
