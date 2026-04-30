import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CAREGIVER_ROLE_VALUES } from "~/lib/constants/roles";
import {
  patientDocumentUploadLinks,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import {
  acceptManagedPatientUploadLinkAgreement,
  createOrGetManagedPatientUploadLink,
  getManagedPatientUploadLinkForCaregiver,
  resolveManagedPatientUploadLinkToken,
  revokeManagedPatientUploadLink,
  UPLOAD_LINK_AGREEMENT_VERSION,
} from "~/lib/services/managed-patient-upload-link.server";
import { createTestContext } from "./utils/test-env";

describe("managed patient upload link service", () => {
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
    await context.db.delete(patientDocumentUploadLinks).run();
    await context.db.delete(patientProfiles).run();
    await context.db.delete(user).run();
  });

  async function seedCaregiverAndProxy() {
    const caregiverId = randomUUID();
    const proxyPatientId = randomUUID();
    const now = new Date();
    await context.db.insert(user).values([
      {
        id: caregiverId,
        email: `${caregiverId}@example.com`,
        name: "Caregiver",
        emailVerified: true,
        image: null,
        role: CAREGIVER_ROLE_VALUES[0],
        preferredLanguage: "en",
        isProxy: false,
        isProfessional: false,
        professionalGrantedBy: null,
        professionalGrantedAt: null,
        proxyOwnerId: null,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: proxyPatientId,
        email: `proxy-${proxyPatientId}@proxy.polaris.internal`,
        name: "Proxy Patient",
        emailVerified: false,
        image: null,
        role: "patient",
        preferredLanguage: "es",
        isProxy: true,
        isProfessional: false,
        professionalGrantedBy: null,
        professionalGrantedAt: null,
        proxyOwnerId: caregiverId,
        banned: false,
        banReason: null,
        banExpires: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    await context.db.insert(patientProfiles).values({
      patientId: proxyPatientId,
      preferredName: "Proxy Patient",
      preferredLanguage: "es",
      dateOfBirth: null,
      primaryDiagnosis: null,
      diagnosisStage: null,
      careFacility: null,
      oncologyLead: null,
      metadata: null,
      carePlanVersion: 1,
      createdAt: now,
      updatedAt: now,
    });
    return { caregiverId, proxyPatientId };
  }

  it("creates a reusable active link without storing the token in plaintext", async () => {
    const { caregiverId, proxyPatientId } = await seedCaregiverAndProxy();

    const created = await createOrGetManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      env: context.env,
    });
    const repeated = await createOrGetManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      env: context.env,
    });

    expect(created.id).toBe(repeated.id);
    expect(created.token).toBe(repeated.token);
    expect(created.token.length).toBeGreaterThanOrEqual(43);

    const rows = await context.db
      .select()
      .from(patientDocumentUploadLinks)
      .where(eq(patientDocumentUploadLinks.id, created.id));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.tokenHash).not.toBe(created.token);
    expect(rows[0]?.tokenCiphertext).not.toContain(created.token);
  });

  it("resolves active tokens and records agreement once", async () => {
    const { caregiverId, proxyPatientId } = await seedCaregiverAndProxy();
    const created = await createOrGetManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      env: context.env,
    });

    const resolvedBefore = await resolveManagedPatientUploadLinkToken(
      created.token,
    );
    expect(resolvedBefore?.patient.id).toBe(proxyPatientId);
    expect(resolvedBefore?.caregiverId).toBe(caregiverId);
    expect(resolvedBefore?.caregiverName).toBe("Caregiver");
    expect(resolvedBefore?.agreementAccepted).toBe(false);
    expect(resolvedBefore?.language).toBe("es");

    await acceptManagedPatientUploadLinkAgreement({
      linkId: created.id,
      ipAddress: "203.0.113.10",
      userAgent: "vitest",
    });

    const resolvedAfter = await resolveManagedPatientUploadLinkToken(
      created.token,
    );
    expect(resolvedAfter?.agreementAccepted).toBe(true);
    expect(resolvedAfter?.agreementVersion).toBe(UPLOAD_LINK_AGREEMENT_VERSION);
  });

  it("revokes active links and prevents future token resolution", async () => {
    const { caregiverId, proxyPatientId } = await seedCaregiverAndProxy();
    const created = await createOrGetManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      env: context.env,
    });

    await revokeManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      linkId: created.id,
    });

    await expect(
      getManagedPatientUploadLinkForCaregiver({
        caregiverId,
        patientId: proxyPatientId,
        env: context.env,
      }),
    ).resolves.toMatchObject({ status: "revoked" });
    await expect(
      resolveManagedPatientUploadLinkToken(created.token),
    ).resolves.toBeNull();
  });
});
