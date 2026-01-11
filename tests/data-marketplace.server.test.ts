import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import {
  campaignExportJobs,
  consentEvents,
  dataCampaigns,
  patientConsents,
  supportAuditEntries,
  user,
} from "~/lib/database/schema";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
} from "~/lib/services/audit-log.server";
import { toggleCampaignConsent } from "~/lib/services/data-marketplace.server";
import { createTestContext } from "./utils/test-env";

describe("data marketplace service", () => {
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

  describe("toggleCampaignConsent", () => {
    it("creates a new consent, event, and audit entry when granting", async () => {
      const { patientId, actorId, campaignId } = await seedCampaign();

      const consent = await toggleCampaignConsent({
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
        patientId,
        actorId,
        campaignId,
        consentGiven: true,
      });
      expect(initial.consentGiven).toBe(true);

      const revoked = await toggleCampaignConsent({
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

    it("cancels queued exports when consent is revoked", async () => {
      const { patientId, actorId, campaignId } = await seedCampaign();
      const now = new Date();
      const jobId = randomUUID();

      await toggleCampaignConsent({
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

      await toggleCampaignConsent({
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
    });
  });
});
