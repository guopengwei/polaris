import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CAREGIVER_ROLE_VALUES } from "~/lib/constants/roles";
import {
  patientDocumentUploadLinks,
  patientDocumentUploadSubmissions,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import {
  claimManagedPatientUploadLinkSubmission,
  createOrGetManagedPatientUploadLink,
  getManagedPatientUploadLinkForCaregiver,
  MANAGED_PATIENT_UPLOAD_LINK_MAX_BYTES,
  MANAGED_PATIENT_UPLOAD_LINK_MAX_USES,
  MANAGED_PATIENT_UPLOAD_LINK_TTL_MS,
  MANAGED_PATIENT_UPLOAD_REQUEST_MAX_BYTES,
  parseManagedPatientPublicUploadFormData,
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
    await context.db.delete(patientDocumentUploadSubmissions).run();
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

  it("creates a short-lived single-use link without storing the token in plaintext", async () => {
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
    const storedLink = rows[0];
    if (!storedLink) throw new Error("Expected stored upload link");
    expect(storedLink.tokenHash).not.toBe(created.token);
    expect(storedLink.tokenCiphertext).not.toContain(created.token);
    expect(storedLink.maxUses).toBe(MANAGED_PATIENT_UPLOAD_LINK_MAX_USES);
    expect(storedLink.maxBytes).toBe(MANAGED_PATIENT_UPLOAD_LINK_MAX_BYTES);
    expect(
      storedLink.expiresAt.getTime() - storedLink.createdAt.getTime(),
    ).toBe(MANAGED_PATIENT_UPLOAD_LINK_TTL_MS);
  });

  it("rejects oversized public request bodies before multipart parsing", async () => {
    expect(MANAGED_PATIENT_UPLOAD_REQUEST_MAX_BYTES).toBe(22 * 1024 * 1024);
    const request = new Request("https://polaris.test/public-upload", {
      method: "POST",
      headers: {
        "content-type": "multipart/form-data; boundary=polaris-test",
        "content-length": String(MANAGED_PATIENT_UPLOAD_REQUEST_MAX_BYTES + 1),
      },
      body: "--polaris-test--\r\n",
    });

    await expect(
      parseManagedPatientPublicUploadFormData(request),
    ).rejects.toMatchObject({ statusCode: 413 });
  });

  it("enforces the public body cap when content length is absent", async () => {
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(
          new Uint8Array(MANAGED_PATIENT_UPLOAD_REQUEST_MAX_BYTES + 1),
        );
        controller.close();
      },
    });
    const request = new Request("https://polaris.test/public-upload", {
      method: "POST",
      headers: {
        "content-type": "multipart/form-data; boundary=polaris-test",
      },
      body: stream,
      duplex: "half",
    } as RequestInit & { duplex: "half" });

    await expect(
      parseManagedPatientPublicUploadFormData(request),
    ).rejects.toMatchObject({ statusCode: 413 });
  });

  it("returns a client error for malformed multipart bodies", async () => {
    const request = new Request("https://polaris.test/public-upload", {
      method: "POST",
      headers: {
        "content-type": "multipart/form-data; boundary=polaris-test",
      },
      body: "not-a-multipart-body",
    });

    await expect(
      parseManagedPatientPublicUploadFormData(request),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it("atomically consumes a single-use link and records per-submission agreement", async () => {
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
    expect(resolvedBefore?.language).toBe("es");

    const acceptedAt = new Date("2026-08-08T12:00:00.000Z");
    const submission = await claimManagedPatientUploadLinkSubmission({
      linkId: created.id,
      patientId: proxyPatientId,
      billingUserId: caregiverId,
      byteCount: 4096,
      ipAddress: "203.0.113.10",
      userAgent: "vitest",
      acceptedAt,
    });
    expect(submission).not.toBeNull();
    if (!submission) throw new Error("Expected upload claim");

    const [storedSubmission] = await context.db
      .select()
      .from(patientDocumentUploadSubmissions)
      .where(eq(patientDocumentUploadSubmissions.id, submission.id));
    expect(storedSubmission).toMatchObject({
      uploadLinkId: created.id,
      patientId: proxyPatientId,
      billingUserId: caregiverId,
      principalType: "anonymous_upload_link",
      agreementVersion: UPLOAD_LINK_AGREEMENT_VERSION,
      byteCount: 4096,
      status: "claimed",
    });
    expect(storedSubmission?.agreementAcceptedAt).toEqual(acceptedAt);

    const [consumedLink] = await context.db
      .select()
      .from(patientDocumentUploadLinks)
      .where(eq(patientDocumentUploadLinks.id, created.id));
    expect(consumedLink).toMatchObject({
      status: "consumed",
      useCount: 1,
      usedBytes: 4096,
    });

    await expect(
      resolveManagedPatientUploadLinkToken(created.token),
    ).resolves.toBeNull();
  });

  it("allows only one racing claim for a single-use token", async () => {
    const { caregiverId, proxyPatientId } = await seedCaregiverAndProxy();
    const created = await createOrGetManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      env: context.env,
    });

    const claim = () =>
      claimManagedPatientUploadLinkSubmission({
        linkId: created.id,
        patientId: proxyPatientId,
        billingUserId: caregiverId,
        byteCount: 1024,
      });
    const results = await Promise.all([claim(), claim()]);

    expect(results.filter(Boolean)).toHaveLength(1);
    const submissions = await context.db
      .select()
      .from(patientDocumentUploadSubmissions);
    expect(submissions.filter((row) => row.status === "claimed")).toHaveLength(
      1,
    );
    expect(submissions.filter((row) => row.status === "rejected")).toHaveLength(
      1,
    );
  });

  it("enforces cumulative byte quotas before upload", async () => {
    const { caregiverId, proxyPatientId } = await seedCaregiverAndProxy();
    const created = await createOrGetManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      env: context.env,
      maxUses: 3,
      maxBytes: 10,
    });

    await expect(
      claimManagedPatientUploadLinkSubmission({
        linkId: created.id,
        patientId: proxyPatientId,
        billingUserId: caregiverId,
        byteCount: 6,
      }),
    ).resolves.not.toBeNull();
    await expect(
      claimManagedPatientUploadLinkSubmission({
        linkId: created.id,
        patientId: proxyPatientId,
        billingUserId: caregiverId,
        byteCount: 5,
      }),
    ).resolves.toBeNull();
    await expect(
      claimManagedPatientUploadLinkSubmission({
        linkId: created.id,
        patientId: proxyPatientId,
        billingUserId: caregiverId,
        byteCount: 4,
      }),
    ).resolves.not.toBeNull();

    const [link] = await context.db
      .select()
      .from(patientDocumentUploadLinks)
      .where(eq(patientDocumentUploadLinks.id, created.id));
    expect(link).toMatchObject({
      status: "consumed",
      useCount: 2,
      usedBytes: 10,
    });
  });

  it("expires stale links and issues a fresh replacement", async () => {
    const { caregiverId, proxyPatientId } = await seedCaregiverAndProxy();
    const created = await createOrGetManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      env: context.env,
    });
    await context.db
      .update(patientDocumentUploadLinks)
      .set({ expiresAt: new Date(Date.now() - 1000) })
      .where(eq(patientDocumentUploadLinks.id, created.id));

    await expect(
      resolveManagedPatientUploadLinkToken(created.token),
    ).resolves.toBeNull();
    const replacement = await createOrGetManagedPatientUploadLink({
      caregiverId,
      patientId: proxyPatientId,
      env: context.env,
    });

    expect(replacement.id).not.toBe(created.id);
    const [expired] = await context.db
      .select()
      .from(patientDocumentUploadLinks)
      .where(eq(patientDocumentUploadLinks.id, created.id));
    expect(expired?.status).toBe("expired");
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
