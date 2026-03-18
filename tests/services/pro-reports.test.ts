import { randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { user } from "~/lib/database/schema";
import { updateAdminCaregiver } from "~/lib/services/admin-caregivers.server";
import { createTestContext } from "../utils/test-env";

describe("admin caregiver pro toggle", () => {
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

  it("sets professional status with grant metadata", async () => {
    const caregiverId = randomUUID();
    const adminId = randomUUID();
    const now = new Date();

    await context?.db.insert(user).values([
      {
        id: caregiverId,
        name: "Professional Caregiver",
        email: uniqueEmail("caregiver"),
        emailVerified: true,
        role: "caregiver_oncologist",
        banned: false,
        banReason: null,
        banExpires: null,
        image: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: adminId,
        name: "Admin User",
        email: uniqueEmail("admin"),
        emailVerified: true,
        role: "admin",
        banned: false,
        banReason: null,
        banExpires: null,
        image: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await updateAdminCaregiver({
      caregiverId,
      isProfessional: true,
      adminId,
    } as never);

    const updated = await context?.db.query.user.findFirst({
      where: eq(user.id, caregiverId),
    });

    expect(updated?.isProfessional).toBe(true);
    expect(updated?.professionalGrantedBy).toBe(adminId);
    expect(updated?.professionalGrantedAt).toBeTruthy();
  });

  it("clears professional grant metadata on revoke", async () => {
    const caregiverId = randomUUID();
    const adminId = randomUUID();
    const now = new Date();

    await context?.db.insert(user).values({
      id: caregiverId,
      name: "Existing Professional",
      email: uniqueEmail("caregiver"),
      emailVerified: true,
      role: "caregiver_oncologist",
      isProfessional: true,
      professionalGrantedBy: adminId,
      professionalGrantedAt: now,
      banned: false,
      banReason: null,
      banExpires: null,
      image: null,
      createdAt: now,
      updatedAt: now,
    });

    await updateAdminCaregiver({
      caregiverId,
      isProfessional: false,
      adminId,
    } as never);

    const updated = await context?.db.query.user.findFirst({
      where: eq(user.id, caregiverId),
    });

    expect(updated?.isProfessional).toBe(false);
    expect(updated?.professionalGrantedBy).toBeNull();
    expect(updated?.professionalGrantedAt).toBeNull();
  });
});

function uniqueEmail(prefix: string) {
  return `${prefix}-${randomUUID()}@example.com`;
}
