import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  campaignExportJobs,
  consentEvents,
  dataCampaigns,
  patientConsents,
  paymentBatches,
  paymentBatchItems,
  rewardLedgerEntries,
  supportAuditEntries,
  user,
} from "~/lib/database/schema";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
} from "~/lib/services/audit-log.server";
import {
  getMarketplaceSnapshot,
  toggleCampaignConsent,
} from "~/lib/services/data-marketplace.server";
import { createTestContext } from "./utils/test-env";

describe("data marketplace service", () => {
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };
  let context: Awaited<ReturnType<typeof createTestContext>>;

  beforeAll(async () => {
    context = await createTestContext({ seed: false, maxBoundParameters: 100 });
    runtime.__CLOUDFLARE_ENV__ = context.env;
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(async () => {
    const { db, env } = context;
    runtime.__CLOUDFLARE_ENV__ = env;
    await db.delete(consentEvents).run();
    await db.delete(patientConsents).run();
    await db.delete(supportAuditEntries).run();
    await db.delete(dataCampaigns).run();
    await db.delete(user).run();
  });

  async function seedCampaign() {
    const now = new Date();
    const patientId = randomUUID();
    const actorId = patientId;
    const campaignId = randomUUID();

    await context.db.insert(user).values({
      id: patientId,
      email: `${patientId}@example.com`,
      name: "Marketplace Patient",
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
      title: "Legacy Consent",
      description: "Restored Polaris campaign",
      campaignType: "academic",
      organizationName: "Legacy Org",
      rewardType: "gift_card",
      rewardAmountCents: 5000,
      rewardCurrency: "USD",
      startDate: now.toISOString(),
      endDate: null,
      status: "active",
      eligibilityCriteria: "Stage III or later",
      dataSnapshotVersion: "v1",
      metadata: JSON.stringify({ rewardValueCents: 5000 }),
      createdBy: null,
      approvedBy: null,
      approvedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return { patientId, actorId, campaignId };
  }

  it("totals older settled compensation by currency without counting recent pending amounts", async () => {
    const { patientId, campaignId } = await seedCampaign();
    const { id: consentId } = await toggleCampaignConsent({
      patientId,
      actorId: patientId,
      campaignId,
      commandId: randomUUID(),
      observedRevision: "new",
      consentGiven: true,
      offerToken: (await getMarketplaceSnapshot(patientId)).campaigns[0]
        ?.offerToken,
    });
    for (const [index, status, currency, amountCents] of [
      [0, "completed", "USD", 500],
      [1, "completed", "SGD", 700],
      [2, "submitted", "SGD", 900],
      ...Array.from(
        { length: 51 },
        (_, i) => [i + 3, "pending", "USD", 100] as const,
      ),
    ] as const) {
      const now = new Date(1_700_000_000_000 + index * 1000);
      await context.db.insert(rewardLedgerEntries).values({
        id: randomUUID(),
        patientId,
        campaignId,
        consentId,
        entryType: "export",
        status,
        currency,
        amountCents,
        createdAt: now,
        updatedAt: now,
      });
    }
    const snapshot = await getMarketplaceSnapshot(patientId);
    expect(snapshot.rewards).toHaveLength(50);
    expect(snapshot.rewards.every((entry) => entry.status === "pending")).toBe(
      true,
    );
    expect(snapshot.settledCompensation).toEqual([
      { currency: "SGD", amountCents: 700 },
      { currency: "USD", amountCents: 500 },
    ]);
  });

  it("limits batch history and item counts to the selected patient", async () => {
    const first = await seedCampaign();
    const second = await seedCampaign();
    const none = await seedCampaign();
    const now = new Date();
    for (const id of ["shared", "other", "own"])
      await context.db.insert(paymentBatches).values({
        id,
        processor: "test",
        createdAt: now,
        updatedAt: now,
      });
    for (const [person, batches] of [
      [first, ["shared", "own"]],
      [second, ["shared", "shared", "other"]],
    ] as const) {
      const consent = await toggleCampaignConsent({
        commandId: randomUUID(),
        observedRevision: "new",
        offerToken: (
          await getMarketplaceSnapshot(person.patientId)
        ).campaigns.find((c) => c.id === person.campaignId)?.offerToken,
        ...person,
        consentGiven: true,
      });
      for (const batchId of batches) {
        const id = randomUUID();
        await context.db.insert(rewardLedgerEntries).values({
          id,
          patientId: person.patientId,
          campaignId: person.campaignId,
          consentId: consent.id,
          entryType: "export",
          amountCents: 100,
          createdAt: now,
          updatedAt: now,
        });
        await context.db.insert(paymentBatchItems).values({
          id,
          batchId,
          ledgerEntryId: id,
          amountCents: 100,
          createdAt: now,
          updatedAt: now,
        });
      }
    }
    const summaries = async (patientId: string) =>
      (await getMarketplaceSnapshot(patientId)).paymentBatches.map((row) => [
        row.id,
        row.itemCount,
      ]);
    expect(await summaries(first.patientId)).toEqual([
      ["shared", 1],
      ["own", 1],
    ]);
    expect(await summaries(second.patientId)).toEqual([
      ["shared", 2],
      ["other", 1],
    ]);
    expect(await summaries(none.patientId)).toEqual([]);
  });

  it("refuses stale or missing signed offers even with unchanged revision", async () => {
    const person = await seedCampaign();
    const offer = (await getMarketplaceSnapshot(person.patientId)).campaigns[0];
    const input = {
      ...person,
      commandId: randomUUID(),
      observedRevision: "new",
      consentGiven: true,
    };
    await expect(toggleCampaignConsent(input)).rejects.toMatchObject({
      statusCode: 409,
    });
    await context.db
      .update(dataCampaigns)
      .set({ description: "new scope", rewardType: "updated" })
      .where(eq(dataCampaigns.id, person.campaignId));
    await expect(
      toggleCampaignConsent({ ...input, offerToken: offer?.offerToken }),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(await context.db.select().from(consentEvents)).toHaveLength(0);
  });

  describe("toggleCampaignConsent", () => {
    it("creates a new consent, event, and audit entry when granting", async () => {
      const { patientId, actorId, campaignId } = await seedCampaign();

      const consent = await toggleCampaignConsent({
        commandId: randomUUID(),
        observedRevision: "new",
        offerToken: (await getMarketplaceSnapshot(patientId)).campaigns.find(
          (c) => c.id === campaignId,
        )?.offerToken,
        patientId,
        actorId,
        campaignId,
        consentGiven: true,
        metadata: { channel: "dashboard" },
        ipAddress: "203.0.113.5",
        userAgent: "vitest",
      });

      expect(consent).toMatchObject({
        campaignId,
        consentGiven: true,
      });

      const storedConsent = await context.db.query.patientConsents.findFirst({
        where: eq(patientConsents.id, consent.id),
      });
      expect(storedConsent?.ipAddress).toBe("203.0.113.5");
      expect(storedConsent?.userAgent).toBe("vitest");
      expect(storedConsent?.metadata).toContain("dashboard");

      const events = await context.db.query.consentEvents.findMany({
        where: eq(consentEvents.consentId, consent.id),
      });
      expect(events).toHaveLength(1);
      expect(events[0]?.eventType).toBe("consent_granted");
      expect(events[0]?.payload).toContain(`"actorId":"${actorId}"`);

      const audits = await context.db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId));
      expect(audits).toHaveLength(1);
      expect(audits[0]?.action).toBe(AUDIT_ACTIONS.GRANTED_CAMPAIGN_CONSENT);
      expect(audits[0]?.resourceType).toBe(AUDIT_RESOURCE_TYPES.DATA_CAMPAIGN);
    });

    it("revokes an existing consent and records the reason", async () => {
      const { patientId, actorId, campaignId } = await seedCampaign();

      const initial = await toggleCampaignConsent({
        commandId: randomUUID(),
        observedRevision: "new",
        offerToken: (await getMarketplaceSnapshot(patientId)).campaigns.find(
          (c) => c.id === campaignId,
        )?.offerToken,
        patientId,
        actorId,
        campaignId,
        consentGiven: true,
      });
      expect(initial.consentGiven).toBe(true);

      const revoked = await toggleCampaignConsent({
        commandId: randomUUID(),
        observedRevision: initial.revision,
        patientId,
        actorId,
        campaignId,
        consentGiven: false,
        revokeReason: "patient_request",
      });

      expect(revoked.consentGiven).toBe(false);

      const stored = await context.db.query.patientConsents.findFirst({
        where: eq(patientConsents.id, revoked.id),
      });
      expect(stored?.revokeReason).toBe("patient_request");
      expect(stored?.revokedAt).not.toBeNull();

      const events = await context.db.query.consentEvents.findMany({
        where: eq(consentEvents.consentId, revoked.id),
      });
      expect(events).toHaveLength(2);
      const revokeEvent = events.find(
        (event) => event.eventType === "consent_revoked",
      );
      expect(revokeEvent).toBeTruthy();
      expect(revokeEvent?.payload).toContain("patient_request");

      const actions = await context.db
        .select()
        .from(supportAuditEntries)
        .where(eq(supportAuditEntries.patientId, patientId));
      const revokeAudit = actions.find(
        (entry) => entry.action === AUDIT_ACTIONS.REVOKED_CAMPAIGN_CONSENT,
      );
      expect(revokeAudit).toBeTruthy();
      expect(revokeAudit?.resourceId).toBe(campaignId);
    });

    it("rolls back a consent change when its audit cannot be written", async () => {
      const person = await seedCampaign();
      const original = await toggleCampaignConsent({
        commandId: randomUUID(),
        observedRevision: "new",
        offerToken: (
          await getMarketplaceSnapshot(person.patientId)
        ).campaigns.find((c) => c.id === person.campaignId)?.offerToken,
        ...person,
        consentGiven: true,
      });
      await context.env.DB.exec(
        "CREATE TRIGGER injected_audit_error BEFORE INSERT ON support_audit_entries BEGIN SELECT RAISE(ABORT, 'audit failed'); END;",
      );
      try {
        await expect(
          toggleCampaignConsent({
            ...person,
            commandId: randomUUID(),
            observedRevision: original.revision,
            consentGiven: false,
          }),
        ).rejects.toThrow();
      } finally {
        await context.env.DB.exec("DROP TRIGGER injected_audit_error");
      }
      expect(
        (
          await context.db.query.patientConsents.findFirst({
            where: eq(patientConsents.id, original.id),
          })
        )?.consentGiven,
      ).toBe(true);
      expect(await context.db.select().from(consentEvents)).toHaveLength(1);
    });

    it("preserves the receipt and history of each committed concurrent change", async () => {
      const person = await seedCampaign();
      const first = await toggleCampaignConsent({
        commandId: randomUUID(),
        observedRevision: "new",
        offerToken: (
          await getMarketplaceSnapshot(person.patientId)
        ).campaigns.find((c) => c.id === person.campaignId)?.offerToken,
        ...person,
        consentGiven: true,
      });
      const attempts = await Promise.allSettled(
        [true, false].map((consentGiven) =>
          toggleCampaignConsent({
            ...person,
            commandId: randomUUID(),
            observedRevision: first.revision,
            consentGiven,
          }),
        ),
      );
      const committed = attempts.flatMap((r) =>
        r.status === "fulfilled" ? [r.value] : [],
      );
      expect(committed).toHaveLength(1);
      expect(committed[0]?.consentGiven).toBe(false);
      const history = await context.db.select().from(consentEvents);
      expect(history).toHaveLength(committed.length + 1);
      const audits = await context.db.select().from(supportAuditEntries);
      expect(audits.map((a) => a.id).sort()).toEqual(
        history.map((e) => e.id).sort(),
      );
      for (const receipt of [first, ...committed]) {
        expect(
          history.some(
            (event) =>
              JSON.parse(event.payload ?? "{}").receiptHash ===
                receipt.receiptHash &&
              (event.eventType === "consent_granted") === receipt.consentGiven,
          ),
        ).toBe(true);
      }
    });

    it("replays only an identical current command and never rebases an old grant", async () => {
      const person = await seedCampaign();
      const grant = {
        ...person,
        commandId: randomUUID(),
        observedRevision: "new",
        offerToken: (
          await getMarketplaceSnapshot(person.patientId)
        ).campaigns.find((c) => c.id === person.campaignId)?.offerToken,
        consentGiven: true,
      };
      const first = await toggleCampaignConsent(grant);
      expect(await toggleCampaignConsent(grant)).toEqual(first);
      const revoke = {
        ...person,
        commandId: randomUUID(),
        observedRevision: first.revision,
        consentGiven: false,
      };
      const latest = await toggleCampaignConsent(revoke);
      expect(await toggleCampaignConsent(revoke)).toEqual(latest);
      await expect(toggleCampaignConsent(grant)).rejects.toMatchObject({
        statusCode: 409,
      });
      await expect(
        toggleCampaignConsent({
          ...grant,
          commandId: randomUUID(),
          observedRevision: first.revision,
        }),
      ).rejects.toMatchObject({ statusCode: 409 });
      await expect(
        toggleCampaignConsent({ ...revoke, revokeReason: "different" }),
      ).rejects.toMatchObject({ statusCode: 409 });
      expect(
        (await getMarketplaceSnapshot(person.patientId)).consents,
      ).toMatchObject([{ revision: latest.revision, consentGiven: false }]);
      expect(await context.db.select().from(consentEvents)).toHaveLength(2);
    });

    it("cancels queued exports when consent is revoked", async () => {
      const { patientId, actorId, campaignId } = await seedCampaign();
      const now = new Date();
      const jobId = randomUUID();

      const first = await toggleCampaignConsent({
        commandId: randomUUID(),
        observedRevision: "new",
        offerToken: (await getMarketplaceSnapshot(patientId)).campaigns.find(
          (c) => c.id === campaignId,
        )?.offerToken,
        patientId,
        actorId,
        campaignId,
        consentGiven: true,
      });

      await context.db.insert(campaignExportJobs).values({
        id: jobId,
        campaignId,
        patientId,
        status: "queued",
        requestedBy: actorId,
        priority: "standard",
        recordCount: null,
        estimatedSizeBytes: null,
        exportUrl: null,
        validationReportKey: null,
        encryptionKeyId: null,
        errorCode: null,
        errorMessage: null,
        createdAt: now,
        startedAt: null,
        completedAt: null,
      });

      await context.db
        .update(dataCampaigns)
        .set({ status: "paused" })
        .where(eq(dataCampaigns.id, campaignId));
      await expect(
        toggleCampaignConsent({
          commandId: randomUUID(),
          observedRevision: first.revision,
          patientId,
          actorId,
          campaignId,
          consentGiven: true,
        }),
      ).rejects.toMatchObject({ statusCode: 409 });
      const completedId = randomUUID();
      await context.db.insert(campaignExportJobs).values({
        id: completedId,
        campaignId,
        patientId,
        requestedBy: actorId,
        status: "completed",
        createdAt: now,
      });
      for (let i = 0; i < 104; i++)
        await context.db.insert(campaignExportJobs).values({
          id: randomUUID(),
          campaignId,
          patientId,
          requestedBy: actorId,
          status: "processing",
          createdAt: now,
        });
      await toggleCampaignConsent({
        commandId: randomUUID(),
        observedRevision: first.revision,
        patientId,
        actorId,
        campaignId,
        consentGiven: false,
        revokeReason: "patient_request",
      });

      const updatedJob = await context.db.query.campaignExportJobs.findFirst({
        where: eq(campaignExportJobs.id, jobId),
      });

      expect(updatedJob?.status).toBe("canceled");
      expect(updatedJob?.errorCode).toBe("CONSENT_REVOKED");
      expect(updatedJob?.completedAt).not.toBeNull();
      expect(
        (
          await context.db.query.campaignExportJobs.findFirst({
            where: eq(campaignExportJobs.id, completedId),
          })
        )?.status,
      ).toBe("completed");
      const event = await context.db.query.consentEvents.findFirst({
        where: eq(consentEvents.eventType, "consent_revoked"),
      });
      expect(JSON.parse(event?.payload ?? "{}").canceledExportJobs).toBe(105);
    });
  });
});
