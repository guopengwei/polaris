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
} from "vitest";
import { CAREGIVER_ROLE_VALUES } from "~/lib/constants/roles";
import { patientProfiles, user } from "~/lib/database/schema";
import {
  createProxyPatient,
  deleteProxyPatient,
  getProxyPatients,
  getProxyPatientsWithProfiles,
  MAX_PROXY_PATIENTS_PER_CAREGIVER,
  resolveBillingUserId,
  resolveProxyContext,
  softDeleteOwnedProxyPatients,
  updateProxyPatientProfile,
} from "~/lib/services/proxy-patient.server";
import { createTestContext } from "./utils/test-env";

describe("proxy patient service", () => {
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
    const { db } = context;
    await db.delete(patientProfiles).run();
    await db.delete(user).run();
  });

  afterEach(() => {
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  async function seedCaregiver() {
    const caregiverId = randomUUID();

    await context.db.insert(user).values({
      id: caregiverId,
      email: `${caregiverId}@example.com`,
      name: "Caregiver",
      emailVerified: true,
      image: null,
      role: CAREGIVER_ROLE_VALUES[0],
      preferredLanguage: "en",
      isProxy: false,
      proxyOwnerId: null,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return caregiverId;
  }

  async function seedPatient() {
    const patientId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      preferredLanguage: "en",
      isProxy: false,
      proxyOwnerId: null,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return patientId;
  }

  async function seedProxyPatient(caregiverId: string, banned = false) {
    const proxyId = randomUUID();
    const now = new Date();

    await context.db.batch([
      context.db.insert(user).values({
        id: proxyId,
        email: `proxy-${proxyId}@proxy.polaris.internal`,
        name: "Proxy Patient",
        emailVerified: false,
        image: null,
        role: "patient",
        preferredLanguage: "en",
        isProxy: true,
        proxyOwnerId: caregiverId,
        banned,
        banReason: banned ? "proxy_deleted" : null,
        banExpires: null,
        createdAt: now,
        updatedAt: now,
      }),
      context.db.insert(patientProfiles).values({
        patientId: proxyId,
        preferredName: "Proxy Patient",
        preferredLanguage: "en",
        dateOfBirth: "1980-01-01",
        primaryDiagnosis: "Breast Cancer",
        diagnosisStage: "Stage II",
        createdAt: now,
        updatedAt: now,
      }),
    ]);

    return proxyId;
  }

  async function expectResponseStatus(
    action: Promise<unknown>,
    expectedStatus: number,
  ) {
    try {
      await action;
      throw new Error("Expected action to throw a Response");
    } catch (error) {
      expect(error).toBeInstanceOf(Response);
      expect((error as Response).status).toBe(expectedStatus);
    }
  }

  describe("resolveProxyContext", () => {
    it("returns proxy context for the owning caregiver", async () => {
      const caregiverId = await seedCaregiver();
      const proxyPatientId = await seedProxyPatient(caregiverId);

      const result = await resolveProxyContext(caregiverId, proxyPatientId);

      expect(result.billingUserId).toBe(caregiverId);
      expect(result.proxyPatient.id).toBe(proxyPatientId);
      expect(result.proxyPatient.isProxy).toBe(true);
    });

    it("throws 404 when proxy patient does not exist", async () => {
      const caregiverId = await seedCaregiver();

      await expectResponseStatus(
        resolveProxyContext(caregiverId, randomUUID()),
        404,
      );
    });

    it("throws 403 when caregiver does not own the proxy patient", async () => {
      const caregiverA = await seedCaregiver();
      const caregiverB = await seedCaregiver();
      const proxyPatientId = await seedProxyPatient(caregiverA);

      await expectResponseStatus(
        resolveProxyContext(caregiverB, proxyPatientId),
        403,
      );
    });

    it("throws 400 when the target user is not a proxy", async () => {
      const caregiverId = await seedCaregiver();
      const patientId = await seedPatient();

      await expectResponseStatus(
        resolveProxyContext(caregiverId, patientId),
        400,
      );
    });

    it("throws 404 when proxy user is soft deleted", async () => {
      const caregiverId = await seedCaregiver();
      const proxyPatientId = await seedProxyPatient(caregiverId, true);

      await expectResponseStatus(
        resolveProxyContext(caregiverId, proxyPatientId),
        404,
      );
    });
  });

  describe("resolveBillingUserId", () => {
    it("returns proxyOwnerId for proxy patients", async () => {
      const caregiverId = await seedCaregiver();
      const proxyPatientId = await seedProxyPatient(caregiverId);

      const billingUserId = await resolveBillingUserId(proxyPatientId);

      expect(billingUserId).toBe(caregiverId);
    });

    it("returns patientId for regular patients", async () => {
      const patientId = await seedPatient();

      const billingUserId = await resolveBillingUserId(patientId);

      expect(billingUserId).toBe(patientId);
    });

    it("returns original patientId when user record is missing", async () => {
      const patientId = randomUUID();

      const billingUserId = await resolveBillingUserId(patientId);

      expect(billingUserId).toBe(patientId);
    });
  });

  describe("getProxyPatients", () => {
    it("returns active proxies for the caregiver", async () => {
      const caregiverA = await seedCaregiver();
      const caregiverB = await seedCaregiver();
      const proxyA1 = await seedProxyPatient(caregiverA);
      const proxyA2 = await seedProxyPatient(caregiverA);
      await seedProxyPatient(caregiverB);
      await seedProxyPatient(caregiverA, true);

      const proxies = await getProxyPatients(caregiverA);

      expect(proxies.map((entry) => entry.id).sort()).toEqual(
        [proxyA1, proxyA2].sort(),
      );
    });
  });

  describe("getProxyPatientsWithProfiles", () => {
    it("returns proxy users joined with profile fields", async () => {
      const caregiverId = await seedCaregiver();
      const proxyPatientId = await seedProxyPatient(caregiverId);

      const proxies = await getProxyPatientsWithProfiles(caregiverId);

      expect(proxies).toHaveLength(1);
      expect(proxies[0]?.id).toBe(proxyPatientId);
      expect(proxies[0]?.primaryDiagnosis).toBe("Breast Cancer");
      expect(proxies[0]?.diagnosisStage).toBe("Stage II");
      expect(proxies[0]?.dateOfBirth).toBe("1980-01-01");
    });
  });

  describe("createProxyPatient", () => {
    it("creates both user and patient profile rows", async () => {
      const caregiverId = await seedCaregiver();

      const proxyPatientId = await createProxyPatient({
        caregiverId,
        name: "New Proxy",
        preferredLanguage: "en",
        dateOfBirth: "1975-04-15",
        primaryDiagnosis: "Lung Cancer",
        diagnosisStage: "Stage III",
      });

      const createdUser = await context.db.query.user.findFirst({
        where: eq(user.id, proxyPatientId),
      });
      const createdProfile = await context.db.query.patientProfiles.findFirst({
        where: eq(patientProfiles.patientId, proxyPatientId),
      });

      expect(createdUser).toBeTruthy();
      expect(createdUser?.isProxy).toBe(true);
      expect(createdUser?.proxyOwnerId).toBe(caregiverId);
      expect(createdUser?.email).toBe(
        `proxy-${proxyPatientId}@proxy.polaris.internal`,
      );
      expect(createdProfile).toBeTruthy();
      expect(createdProfile?.preferredName).toBe("New Proxy");
      expect(createdProfile?.primaryDiagnosis).toBe("Lung Cancer");
    });

    it("throws 429 after caregiver reaches max proxy patient limit", async () => {
      const caregiverId = await seedCaregiver();

      for (
        let index = 0;
        index < MAX_PROXY_PATIENTS_PER_CAREGIVER;
        index += 1
      ) {
        await createProxyPatient({
          caregiverId,
          name: `Proxy ${index}`,
          preferredLanguage: "en",
        });
      }

      await expectResponseStatus(
        createProxyPatient({
          caregiverId,
          name: "One Too Many",
          preferredLanguage: "en",
        }),
        429,
      );
    });
  });

  describe("deleteProxyPatient", () => {
    it("soft deletes proxy patient with proxy_deleted reason", async () => {
      const caregiverId = await seedCaregiver();
      const proxyPatientId = await seedProxyPatient(caregiverId);

      await deleteProxyPatient(caregiverId, proxyPatientId);

      const deleted = await context.db.query.user.findFirst({
        where: eq(user.id, proxyPatientId),
      });

      expect(deleted?.banned).toBe(true);
      expect(deleted?.banReason).toBe("proxy_deleted");
    });

    it("throws 403 for non-owner caregiver", async () => {
      const caregiverA = await seedCaregiver();
      const caregiverB = await seedCaregiver();
      const proxyPatientId = await seedProxyPatient(caregiverA);

      await expectResponseStatus(
        deleteProxyPatient(caregiverB, proxyPatientId),
        403,
      );
    });
  });

  describe("updateProxyPatientProfile", () => {
    it("updates owned proxy patient name and profile fields", async () => {
      const caregiverId = await seedCaregiver();
      const proxyPatientId = await seedProxyPatient(caregiverId);

      await updateProxyPatientProfile({
        caregiverId,
        proxyPatientId,
        name: "Updated Patient",
        dateOfBirth: "1975-04-15",
        primaryDiagnosis: "Lung Cancer",
        diagnosisStage: "Stage III",
      });

      const updatedUser = await context.db.query.user.findFirst({
        where: eq(user.id, proxyPatientId),
      });
      const updatedProfile = await context.db.query.patientProfiles.findFirst({
        where: eq(patientProfiles.patientId, proxyPatientId),
      });

      expect(updatedUser?.name).toBe("Updated Patient");
      expect(updatedProfile?.preferredName).toBe("Updated Patient");
      expect(updatedProfile?.dateOfBirth).toBe("1975-04-15");
      expect(updatedProfile?.primaryDiagnosis).toBe("Lung Cancer");
      expect(updatedProfile?.diagnosisStage).toBe("Stage III");
    });

    it("throws 403 for non-owner caregiver", async () => {
      const caregiverA = await seedCaregiver();
      const caregiverB = await seedCaregiver();
      const proxyPatientId = await seedProxyPatient(caregiverA);

      await expectResponseStatus(
        updateProxyPatientProfile({
          caregiverId: caregiverB,
          proxyPatientId,
          name: "Updated Patient",
          dateOfBirth: "1975-04-15",
          primaryDiagnosis: "Lung Cancer",
          diagnosisStage: "Stage III",
        }),
        403,
      );
    });
  });

  describe("softDeleteOwnedProxyPatients", () => {
    it("soft deletes only proxies owned by the caregiver", async () => {
      const caregiverA = await seedCaregiver();
      const caregiverB = await seedCaregiver();
      const ownedProxy = await seedProxyPatient(caregiverA);
      const otherProxy = await seedProxyPatient(caregiverB);
      await seedPatient();

      await softDeleteOwnedProxyPatients(caregiverA, "owner_deleted");

      const owned = await context.db.query.user.findFirst({
        where: eq(user.id, ownedProxy),
      });
      const other = await context.db.query.user.findFirst({
        where: eq(user.id, otherProxy),
      });

      expect(owned?.banned).toBe(true);
      expect(owned?.banReason).toBe("owner_deleted");
      expect(other?.banned).toBe(false);
    });
  });
});
