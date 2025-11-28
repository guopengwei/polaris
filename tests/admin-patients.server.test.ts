import { randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { user } from "~/lib/database/schema";
import {
  addSupportConnection,
  createAdminPatient,
  getAdminPatient,
  listAdminPatients,
  updateAdminPatient,
} from "~/lib/services/admin-patients.server";
import { createTestContext } from "./utils/test-env";

describe("admin patient service", () => {
  let context: Awaited<ReturnType<typeof createTestContext>> | null = null;

  beforeEach(async () => {
    context = await createTestContext();
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterEach(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: unknown })
      .__CLOUDFLARE_ENV__;
    context?.dispose();
    context = null;
  });

  it("creates a patient with a profile", async () => {
    const email = uniqueEmail("patient");
    const patient = await createAdminPatient({
      name: "Test Patient",
      email,
      primaryDiagnosis: "Breast Cancer",
    });

    expect(patient.name).toBe("Test Patient");
    expect(patient.profile.primaryDiagnosis).toBe("Breast Cancer");

    const summaries = await listAdminPatients();
    const found = summaries.find((entry) => entry.email === email);
    expect(found?.name).toBe("Test Patient");
  });

  it("updates patient attributes and profile fields", async () => {
    const email = uniqueEmail("patient");
    const created = await createAdminPatient({
      name: "Original Name",
      email,
      primaryDiagnosis: "Lung Cancer",
    });

    const updated = await updateAdminPatient({
      patientId: created.id,
      name: "Updated Name",
      careFacility: "City Hospital",
      diagnosisStage: "Stage II",
    });

    expect(updated.name).toBe("Updated Name");
    expect(updated.profile.careFacility).toBe("City Hospital");
    expect(updated.profile.diagnosisStage).toBe("Stage II");
  });

  it("creates support connections for a patient", async () => {
    const email = uniqueEmail("patient");
    const patient = await createAdminPatient({
      name: "Support Target",
      email,
    });

    const adminId = `admin-${randomUUID()}`;
    await context?.db.insert(user).values({
      id: adminId,
      name: "Admin User",
      email: uniqueEmail("admin"),
      emailVerified: true,
      role: "admin",
      banned: false,
      banReason: null,
      banExpires: null,
      image: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const caregiverEmail = uniqueEmail("caregiver");
    await addSupportConnection({
      patientId: patient.id,
      caregiverEmail,
      accessLevel: "edit",
      relationship: "Sister",
      status: "accepted",
      actorId: adminId,
    });

    const detail = await getAdminPatient(patient.id);
    expect(detail?.supportTeamConnections).toHaveLength(1);
    const [connection] = detail?.supportTeamConnections ?? [];
    expect(connection?.relationship).toBe("Sister");
    expect(connection?.accessLevel).toBe("edit");
    expect(connection?.status).toBe("accepted");
  });
});

function uniqueEmail(prefix: string) {
  return `${prefix}-${randomUUID()}@example.com`;
}
