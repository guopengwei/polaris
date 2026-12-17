import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import {
  campaignMatches,
  dataCampaigns,
  dataExports,
  patientConsents,
  paymentBatches,
  paymentBatchItems,
  rewardLedgerEntries,
  user,
} from "~/lib/database/schema";
import { createTestContext } from "./utils/test-env";

/**
 * Integration coverage for the R&D contribution dashboard loader.
 */
describe("dashboard R&D contribution loader", () => {
  const contextPromise = createTestContext();
  let dispose: () => void;

  beforeAll(async () => {
    const context = await contextPromise;
    dispose = context.dispose;
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    dispose?.();
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
      .__CLOUDFLARE_ENV__;
  });

  it("summarises research data and rejects stale consent commands", {
    timeout: 20000,
  }, async () => {
    const { db, env } = await contextPromise;
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = env;

    const patientId = randomUUID();
    const campaignId = randomUUID();
    const consentId = randomUUID();
    const ledgerId = randomUUID();
    const batchId = randomUUID();
    const now = new Date();

    await db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Market Tester",
      emailVerified: true,
      image: null,
      role: "patient",
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(dataCampaigns).values({
      id: campaignId,
      title: "Trusted Research",
      description: "Collecting longitudinal labs",
      campaignType: "academic",
      organizationName: "Baseline Org",
      rewardType: "tango_amazon_gift_card",
      rewardAmountCents: 2500,
      rewardCurrency: "USD",
      startDate: now.toISOString(),
      endDate: null,
      status: "active",
      eligibilityCriteria: "Patients with biomarker data",
      dataSnapshotVersion: "v1",
      metadata: JSON.stringify({
        rewardValueCents: 2500,
        organization: "Trusted Research",
        cohortDescription: "Stage III cohort",
      }),
      createdBy: null,
      approvedBy: null,
      approvedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(patientConsents).values({
      id: consentId,
      patientId,
      campaignId,
      consentGiven: true,
      consentDate: now,
      consentFormVersion: "1.0",
      payloadHash: null,
      metadata: null,
      revokedAt: null,
      revokeReason: null,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(rewardLedgerEntries).values({
      id: ledgerId,
      patientId,
      campaignId,
      consentId,
      entryType: "payout",
      status: "completed",
      amountCents: 2500,
      currency: "USD",
      reference: "BATCH-1",
      notes: "Approved",
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(paymentBatches).values({
      id: batchId,
      processor: "stripe",
      status: "submitted",
      submittedBy: null,
      submittedAt: now,
      notes: null,
      metadata: null,
      retryAttempts: 0,
      createdAt: now,
      updatedAt: now,
    });

    await db.insert(paymentBatchItems).values({
      id: randomUUID(),
      batchId,
      ledgerEntryId: ledgerId,
      status: "completed",
      amountCents: 2500,
      currency: "USD",
      errorCode: null,
      errorMessage: null,
      metadata: null,
      updatedAt: now,
      createdAt: now,
    });

    await db.insert(dataExports).values({
      id: randomUUID(),
      patientId,
      campaignId,
      exportDate: now,
      dataTypes: JSON.stringify(["labs", "imaging"]),
      anonymizedData: null,
      recordCount: 42,
      paymentStatus: "completed",
      paymentReference: "PAY-123",
      createdAt: now,
    });

    await db.insert(campaignMatches).values({
      id: randomUUID(),
      campaignId,
      patientId,
      eligibilityStatus: "matched",
      matchReason: "biomarker coverage",
      matchedAt: now,
      updatedAt: now,
    });

    const session = {
      user: {
        id: patientId,
        email: `${patientId}@example.com`,
        name: "Market Tester",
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

    const { loader: rndContributionLoader } = await import(
      "~/routes/dashboard/research-contribution"
    );

    const request = new Request(
      "http://localhost/dashboard/research-contribution",
    );
    const response = await rndContributionLoader({ request } as never);

    expect(response.data.matches).toHaveLength(1);
    expect(response.data.campaigns[0]).toMatchObject({
      title: "Trusted Research",
      organizationName: "Trusted Research",
      rewardValue: 2500,
    });
    expect(response.data.consents[0]).toMatchObject({
      campaignId,
      consentGiven: true,
    });
    expect(response.data.rewards[0]).toMatchObject({
      campaignId,
      amountCents: 2500,
      status: "completed",
    });
    expect(response.data.exports[0]).toMatchObject({
      campaignId,
      recordCount: 42,
      paymentStatus: "completed",
    });
    expect(response.data.paymentBatches[0]).toMatchObject({
      id: batchId,
      itemCount: 1,
      status: "submitted",
    });
    expect(requireUser).toHaveBeenCalledTimes(1);
    const { action } = await import("~/routes/dashboard/research-contribution");
    const submit = (body: Record<string, string>) =>
      action({
        request: new Request(request.url, {
          method: "POST",
          body: new URLSearchParams(body),
        }),
      } as never);
    const command = {
      intent: "toggle-consent",
      campaignId,
      consentGiven: "false",
      commandId: randomUUID(),
      observedRevision: response.data.consents[0]?.revision ?? "",
    };
    expect((await submit(command)).data).toMatchObject({
      status: "success",
      consent: { consentGiven: false },
    });
    expect(
      (
        await submit({
          ...command,
          commandId: randomUUID(),
          consentGiven: "true",
        })
      ).data,
    ).toMatchObject({ status: "error" });
    expect((await submit({ ...command, commandId: "" })).data).toMatchObject({
      status: "error",
    });
    expect(
      (await rndContributionLoader({ request } as never)).data.consents[0]
        ?.consentGiven,
    ).toBe(false);
  });
});
