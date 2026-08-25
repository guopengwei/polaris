import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import {
  account,
  documents,
  patientCaregivers,
  patientProfiles,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

describe("data migrations", () => {
  const contextPromise = createTestContext();
  let dispose: () => void;
  let db: Awaited<typeof contextPromise>["db"];

  beforeAll(async () => {
    const context = await contextPromise;
    dispose = context.dispose;
    db = context.db;
  });

  afterAll(() => {
    dispose?.();
  });

  it("hydrates bootstrap users with expected roles", async () => {
    const adminUser = await db.query.user.findFirst({
      where: eq(user.email, "admin@example.com"),
    });
    expect(adminUser?.role).toBe("admin");

    const patientUser = await db.query.user.findFirst({
      where: eq(user.email, "john@example.com"),
    });
    expect(patientUser?.role).toBe("user");
  });

  it("links patient profile and care team records", async () => {
    const profile = await db.query.patientProfiles.findFirst({
      where: eq(patientProfiles.patientId, "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ"),
    });
    expect(profile?.primaryDiagnosis).toMatch(/colorectal cancer/i);
    if (!profile) {
      throw new Error("Patient profile not seeded");
    }

    const caregivers = await db
      .select({
        caregiverEmail: user.email,
        status: patientCaregivers.status,
      })
      .from(patientCaregivers)
      .innerJoin(user, eq(patientCaregivers.caregiverId, user.id))
      .where(eq(patientCaregivers.patientId, profile.patientId));
    expect(caregivers).toHaveLength(1);
    expect(caregivers[0]?.caregiverEmail).toBe("caregiver@example.com");
  });

  it("seeds Better Auth account credentials", async () => {
    const credentialAccount = await db
      .select()
      .from(account)
      .where(
        and(
          eq(account.userId, "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ"),
          eq(account.providerId, "credential"),
        ),
      );
    expect(credentialAccount.length).toBe(1);
    expect(credentialAccount[0]?.issuer).toBe("local:credential");
    expect(credentialAccount[0]?.accountId).toBe(
      "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ",
    );
    expect(credentialAccount[0]?.password).toBeTruthy();
  });

  it("applies document ingestion defaults", async () => {
    const docs = await db.select().from(documents);
    expect(docs).toHaveLength(1);
    expect(docs[0]?.status).toBe("ready");
    expect(docs[0]?.storageKey).toContain("patients/");
  });
});
