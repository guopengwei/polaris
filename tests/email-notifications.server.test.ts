import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CAREGIVER_ROLE_VALUES } from "~/lib/constants/roles";
import { user } from "~/lib/database/schema";
import {
  resolveNotificationRecipient,
  resolveNotificationRecipientUser,
} from "~/lib/services/email-notifications.server";
import { createTestContext } from "./utils/test-env";

describe("email notification recipient resolution", () => {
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
    await context.db.delete(user).run();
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

  it("returns the patient recipient for regular patient accounts", async () => {
    const patientId = await seedPatient();

    const recipient = await resolveNotificationRecipientUser(patientId);

    expect(recipient).toMatchObject({
      userId: patientId,
      isProxyTarget: false,
      name: "Patient",
    });
    expect(recipient?.email).toContain("@example.com");
  });

  it("routes proxy patient notifications to the owning caregiver", async () => {
    const caregiverId = await seedCaregiver();
    const proxyPatientId = randomUUID();

    await context.db.insert(user).values({
      id: proxyPatientId,
      email: `proxy-${proxyPatientId}@proxy.polaris.internal`,
      name: "Proxy Patient",
      emailVerified: false,
      image: null,
      role: "patient",
      preferredLanguage: "en",
      isProxy: true,
      proxyOwnerId: caregiverId,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const recipient = await resolveNotificationRecipientUser(proxyPatientId);
    const email = await resolveNotificationRecipient(proxyPatientId);

    expect(recipient).toMatchObject({
      userId: caregiverId,
      name: "Caregiver",
      isProxyTarget: true,
    });
    expect(email).toBe(`${caregiverId}@example.com`);
  });

  it("returns null when the patient does not exist", async () => {
    const email = await resolveNotificationRecipient(randomUUID());
    expect(email).toBeNull();
  });
});
