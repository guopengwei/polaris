import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";

import {
  dataCampaigns,
  patientConsents,
  supportAuditEntries,
  user,
} from "~/lib/database/schema";
import {
  getMarketplaceSnapshot,
  toggleCampaignConsent,
} from "~/lib/services/data-marketplace.server";
import { createTestContext } from "./utils/test-env";

describe("consent receipt routes", () => {
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext();
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    const { db, env } = context;
    runtime.__CLOUDFLARE_ENV__ = env;
    vi.resetModules();
    vi.clearAllMocks();
    await db.delete(supportAuditEntries).run();
    await db.delete(patientConsents).run();
    await db.delete(dataCampaigns).run();
    await db.delete(user).run();
  });

  async function seedCampaignAndPatient() {
    const now = new Date();
    const patientId = randomUUID();
    const campaignId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Receipt Patient",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(dataCampaigns).values({
      id: campaignId,
      title: "Receipt Campaign",
      description: "Test receipt download",
      campaignType: "academic",
      organizationName: "Test Org",
      rewardType: "gift_card",
      rewardAmountCents: 1200,
      rewardCurrency: "USD",
      startDate: now.toISOString(),
      endDate: null,
      status: "active",
      eligibilityCriteria: "Any",
      dataSnapshotVersion: "v1",
      metadata: null,
      createdBy: null,
      approvedBy: null,
      approvedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return { patientId, campaignId };
  }

  it("downloads a verifiable receipt for a patient", async () => {
    const { patientId, campaignId } = await seedCampaignAndPatient();
    const now = new Date();

    const consent = await toggleCampaignConsent({
      commandId: randomUUID(),
      observedRevision: "new",
      offerToken: (await getMarketplaceSnapshot(patientId)).campaigns.find(
        (c) => c.id === campaignId,
      )?.offerToken,
      patientId,
      actorId: patientId,
      campaignId,
      consentGiven: true,
      ipAddress: "203.0.113.5",
      userAgent: "vitest",
    });

    const session = {
      user: {
        id: patientId,
        email: `${patientId}@example.com`,
        name: "Receipt Patient",
        role: "patient" as const,
      },
      session: {
        id: randomUUID(),
        createdAt: now,
        updatedAt: now,
      },
    } as const;

    const requireUser = vi.fn(() => session);
    vi.doMock("~/middlewares/auth-guard", () => ({
      requireUser,
    }));

    const { loader } = await import(
      "~/routes/dashboard/research-contribution.receipt.$consentId"
    );

    const request = new Request(
      `http://localhost/dashboard/research-contribution/receipt/${consent.id}?format=json`,
    );
    const response = await loader({
      request,
      params: { consentId: consent.id },
    } as never);

    const payload = response.data as unknown as {
      verified: boolean;
      receiptHash: string | null;
      computedReceiptHash: string | null;
      receipt: unknown;
    };

    expect(payload.verified).toBe(true);
    expect(payload.receiptHash).toBe(payload.computedReceiptHash);
    expect(payload.receipt).toMatchObject({
      consentId: consent.id,
      consentGiven: true,
      retention: "indefinite",
      deidentification: { policyVersion: "structured_allowlist_v2" },
    });
  });

  it("allows admins to download receipts and logs access", async () => {
    const { patientId, campaignId } = await seedCampaignAndPatient();
    const now = new Date();
    const adminId = randomUUID();

    await context.db.insert(user).values({
      id: adminId,
      email: `${adminId}@example.com`,
      name: "Receipt Admin",
      emailVerified: true,
      image: null,
      role: "admin",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    const consent = await toggleCampaignConsent({
      commandId: randomUUID(),
      observedRevision: "new",
      offerToken: (await getMarketplaceSnapshot(patientId)).campaigns.find(
        (c) => c.id === campaignId,
      )?.offerToken,
      patientId,
      actorId: patientId,
      campaignId,
      consentGiven: true,
    });

    const session = {
      user: {
        id: adminId,
        email: `${adminId}@example.com`,
        name: "Receipt Admin",
        role: "admin" as const,
      },
      session: {
        id: randomUUID(),
        createdAt: now,
        updatedAt: now,
      },
    } as const;

    const requireUser = vi.fn(() => session);
    vi.doMock("~/middlewares/auth-guard", () => ({
      requireUser,
    }));

    const { loader } = await import(
      "~/routes/admin/consents.receipt.$consentId"
    );

    const request = new Request(
      `http://localhost/admin/consents/${consent.id}/receipt?format=json`,
    );
    const response = await loader({
      request,
      params: { consentId: consent.id },
    } as never);

    const payload = response.data as unknown as { verified: boolean };
    expect(payload.verified).toBe(true);

    const entries = await context.db
      .select()
      .from(supportAuditEntries)
      .where(eq(supportAuditEntries.action, "viewed_consent_receipt"));

    expect(entries).toHaveLength(1);
    expect(entries[0]?.actorId).toBe(adminId);
    expect(entries[0]?.patientId).toBe(patientId);
  });
});
