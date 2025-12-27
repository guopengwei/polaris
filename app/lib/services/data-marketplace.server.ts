import { and, eq, inArray } from "drizzle-orm";
import { nanoid } from "nanoid";

import { db } from "~/lib/database/db.server";
import {
  campaignMatches,
  consentEvents,
  dataCampaigns,
  dataExports,
  patientConsents,
  paymentBatchItems,
  rewardLedgerEntries,
} from "~/lib/database/schema";
import { en } from "~/lib/i18n/locales/en";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
  createAuditEntry,
} from "~/lib/services/audit-log.server";
import { MarketplaceActionError } from "~/lib/services/errors";

type CampaignRecord = Awaited<
  ReturnType<typeof db.query.dataCampaigns.findMany>
>[number];
type ConsentRecord = Awaited<
  ReturnType<typeof db.query.patientConsents.findMany>
>[number];
type LedgerRecord = Awaited<
  ReturnType<typeof db.query.rewardLedgerEntries.findMany>
>[number];
type ExportRecord = Awaited<
  ReturnType<typeof db.query.dataExports.findMany>
>[number];

export type DataCampaign = {
  id: string;
  title: string;
  description: string | null;
  rewardType: string | null;
  rewardValue: number | null;
  status: string;
  organizationName: string | null;
  createdAt: string;
  cohortDescription: string | null;
};

export type CampaignConsent = {
  id: string;
  campaignId: string;
  consentGiven: boolean;
  consentDate: string | null;
  revokedAt: string | null;
  revokeReason: string | null;
};

export type RewardLedgerEntry = {
  id: string;
  campaignId: string;
  entryType: string;
  status: string;
  amountCents: number;
  currency: string;
  notes: string | null;
  createdAt: string;
};

export type DataExportRecord = {
  id: string;
  campaignId: string;
  exportDate: string;
  dataTypes: string[];
  recordCount: number;
  exportFormat: string;
  downloadUrl: string | null;
  urlExpiresAt: string | null;
  paymentStatus: string;
  paymentReference: string | null;
};

export type MarketplaceSnapshot = {
  campaigns: DataCampaign[];
  consents: CampaignConsent[];
  rewards: RewardLedgerEntry[];
  exports: DataExportRecord[];
  matches: CampaignMatchRecord[];
  paymentBatches: Array<{
    id: string;
    status: string;
    processor: string;
    submittedAt: string | null;
    itemCount: number;
  }>;
};

type ToggleConsentInput = {
  patientId: string;
  actorId: string;
  campaignId: string;
  consentGiven: boolean;
  messages?: MarketplaceConsentErrorMessages;
  payloadHash?: string | null;
  metadata?: Record<string, unknown> | null;
  revokeReason?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
};

export type MarketplaceConsentErrorMessages = {
  campaignNotFound: string;
  campaignNotAcceptingResponses: string;
  consentChangeNotConfirmed: string;
};

const DEFAULT_CONSENT_ERROR_MESSAGES: MarketplaceConsentErrorMessages =
  en.dashboard.marketplace.apiErrors;

export async function getMarketplaceSnapshot(
  patientId: string,
  options: {
    campaignTitleFallback?: string;
  } = {},
): Promise<MarketplaceSnapshot> {
  const campaignTitleFallback =
    options.campaignTitleFallback ??
    en.dashboard.marketplace.cohortMatches.unknownCampaign;
  const [campaigns, consents, rewards, exports, matches, batches] =
    await Promise.all([
      db.query.dataCampaigns.findMany({
        orderBy: (campaign, { desc: orderDesc }) => [
          orderDesc(campaign.createdAt),
        ],
      }),
      db.query.patientConsents.findMany({
        where: eq(patientConsents.patientId, patientId),
      }),
      db.query.rewardLedgerEntries.findMany({
        where: eq(rewardLedgerEntries.patientId, patientId),
        orderBy: (entry, { desc: orderDesc }) => [orderDesc(entry.createdAt)],
        limit: 50,
      }),
      db.query.dataExports.findMany({
        where: eq(dataExports.patientId, patientId),
        orderBy: (entry, { desc: orderDesc }) => [orderDesc(entry.exportDate)],
      }),
      db.query.campaignMatches.findMany({
        where: eq(campaignMatches.patientId, patientId),
      }),
      db.query.paymentBatches.findMany({
        orderBy: (batch, { desc: orderDesc }) => [orderDesc(batch.createdAt)],
        limit: 10,
      }),
    ]);

  const batchIds = batches.map((batch) => batch.id);
  const batchItems = batchIds.length
    ? await db
        .select()
        .from(paymentBatchItems)
        .where(inArray(paymentBatchItems.batchId, batchIds))
    : [];

  const itemsByBatchId = new Map<string, (typeof batchItems)[number][]>();
  for (const item of batchItems) {
    const list = itemsByBatchId.get(item.batchId) ?? [];
    list.push(item);
    itemsByBatchId.set(item.batchId, list);
  }

  const normalizedCampaigns = campaigns.map((campaign) =>
    normalizeCampaign(campaign, { titleFallback: campaignTitleFallback }),
  );
  const consentMap = consents.map(normalizeConsent);
  const rewardEntries = rewards.map(normalizeRewardEntry);
  const exportEntries = exports.map(normalizeExportEntry);

  const matchEntries = matches.map(normalizeMatch);
  const paymentSummaries = batches.map((batch) => {
    const countMatchingItems = itemsByBatchId.get(batch.id)?.length ?? 0;
    return {
      id: batch.id,
      status: batch.status,
      processor: batch.processor,
      submittedAt: toIsoString(batch.submittedAt),
      itemCount: countMatchingItems,
    };
  });

  return {
    campaigns: normalizedCampaigns,
    consents: consentMap,
    rewards: rewardEntries,
    exports: exportEntries,
    matches: matchEntries,
    paymentBatches: paymentSummaries,
  };
}

export async function toggleCampaignConsent({
  patientId,
  actorId,
  campaignId,
  consentGiven,
  messages = DEFAULT_CONSENT_ERROR_MESSAGES,
  payloadHash,
  metadata,
  revokeReason,
  ipAddress,
  userAgent,
}: ToggleConsentInput): Promise<CampaignConsent> {
  const now = new Date();
  const metadataJson = metadata ? JSON.stringify(metadata) : null;

  return db.transaction(async (tx) => {
    const campaign = await tx.query.dataCampaigns.findFirst({
      where: eq(dataCampaigns.id, campaignId),
    });
    if (!campaign) {
      throw new MarketplaceActionError(messages.campaignNotFound, 404);
    }
    if (campaign.status !== "active") {
      throw new MarketplaceActionError(
        messages.campaignNotAcceptingResponses,
        409,
      );
    }

    const existing = await tx.query.patientConsents.findFirst({
      where: and(
        eq(patientConsents.patientId, patientId),
        eq(patientConsents.campaignId, campaignId),
      ),
    });

    const consentId = existing?.id ?? nanoid();
    const serializedMetadata = metadataJson ?? existing?.metadata ?? null;
    const updatedPayloadHash = payloadHash ?? existing?.payloadHash ?? null;

    if (existing) {
      await tx
        .update(patientConsents)
        .set({
          consentGiven,
          consentDate: now,
          revokedAt: consentGiven ? null : now,
          revokeReason: consentGiven ? null : (revokeReason ?? null),
          metadata: serializedMetadata,
          payloadHash: updatedPayloadHash,
          ipAddress: ipAddress ?? existing.ipAddress ?? null,
          userAgent: userAgent ?? existing.userAgent ?? null,
          updatedAt: now,
        })
        .where(eq(patientConsents.id, existing.id));
    } else {
      await tx.insert(patientConsents).values({
        id: consentId,
        patientId,
        campaignId,
        consentGiven,
        consentDate: now,
        consentFormVersion: campaign.dataSnapshotVersion ?? "v1",
        payloadHash: updatedPayloadHash,
        metadata: serializedMetadata,
        ipAddress: ipAddress ?? null,
        userAgent: userAgent ?? null,
        revokedAt: consentGiven ? null : now,
        revokeReason: consentGiven ? null : (revokeReason ?? null),
        createdAt: now,
        updatedAt: now,
      });
    }

    await tx.insert(consentEvents).values({
      id: nanoid(),
      consentId,
      eventType: consentGiven ? "consent_granted" : "consent_revoked",
      payload: JSON.stringify({
        actorId,
        consentGiven,
        previousConsent: existing?.consentGiven ?? null,
        revokeReason,
        metadata,
        ipAddress,
        userAgent,
      }),
      createdAt: now,
    });

    const updatedConsent = await tx.query.patientConsents.findFirst({
      where: eq(patientConsents.id, consentId),
    });

    if (!updatedConsent) {
      throw new MarketplaceActionError(messages.consentChangeNotConfirmed, 500);
    }

    const normalizedConsent = normalizeConsent(updatedConsent);

    await createAuditEntry({
      actorId,
      patientId,
      action: consentGiven
        ? AUDIT_ACTIONS.GRANTED_CAMPAIGN_CONSENT
        : AUDIT_ACTIONS.REVOKED_CAMPAIGN_CONSENT,
      resourceType: AUDIT_RESOURCE_TYPES.DATA_CAMPAIGN,
      resourceId: campaignId,
      metadata: {
        consentGiven,
        campaignId,
        revokeReason,
        ipAddress: ipAddress ?? undefined,
        userAgent: userAgent ?? undefined,
      },
    });

    return normalizedConsent;
  });
}

function normalizeCampaign(
  campaign: CampaignRecord,
  copy: { titleFallback: string },
): DataCampaign {
  const titleFallback = copy.titleFallback;
  const metadata =
    (campaign.metadata
      ? safeParseJson<Record<string, unknown>>(campaign.metadata)
      : null) ?? {};
  const rewardValue =
    typeof metadata.rewardValueCents === "number"
      ? Math.round(metadata.rewardValueCents)
      : null;
  const organization =
    typeof metadata.organization === "string"
      ? metadata.organization
      : (campaign.organizationName ?? null);

  return {
    id: campaign.id,
    title: campaign.title ?? titleFallback,
    description: campaign.description ?? null,
    rewardType: campaign.rewardType,
    rewardValue,
    status: campaign.status ?? "draft",
    organizationName: organization,
    createdAt: ensureIsoString(campaign.createdAt),
    cohortDescription:
      typeof metadata.cohortDescription === "string"
        ? metadata.cohortDescription
        : null,
  };
}

function normalizeConsent(consent: ConsentRecord): CampaignConsent {
  return {
    id: consent.id,
    campaignId: consent.campaignId,
    consentGiven: Boolean(consent.consentGiven),
    consentDate: toIsoString(consent.consentDate),
    revokedAt: toIsoString(consent.revokedAt),
    revokeReason: consent.revokeReason ?? null,
  };
}

function normalizeRewardEntry(entry: LedgerRecord): RewardLedgerEntry {
  return {
    id: entry.id,
    campaignId: entry.campaignId,
    entryType: entry.entryType,
    status: entry.status,
    amountCents: entry.amountCents,
    currency: entry.currency ?? "USD",
    notes: entry.notes ?? null,
    createdAt: ensureIsoString(entry.createdAt),
  };
}

function normalizeExportEntry(entry: ExportRecord): DataExportRecord {
  return {
    id: entry.id,
    campaignId: entry.campaignId,
    exportDate: ensureIsoString(entry.exportDate),
    dataTypes: safeParseArray(entry.dataTypes),
    recordCount: entry.recordCount,
    exportFormat: entry.exportFormat ?? "json",
    downloadUrl: entry.downloadUrl ?? null,
    urlExpiresAt: toIsoString(entry.urlExpiresAt),
    paymentStatus: entry.paymentStatus,
    paymentReference: entry.paymentReference ?? null,
  };
}

function normalizeMatch(
  match: typeof campaignMatches.$inferSelect,
): CampaignMatchRecord {
  return {
    id: match.id,
    campaignId: match.campaignId,
    patientId: match.patientId,
    eligibilityStatus: match.eligibilityStatus,
    matchReason: match.matchReason ?? null,
    matchedAt: ensureIsoString(match.matchedAt),
  };
}

function safeParseJson<T>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function safeParseArray(value: string | null | undefined) {
  if (!value) return [];
  const parsed = safeParseJson<string[]>(value);
  if (Array.isArray(parsed)) return parsed;
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function toIsoString(value: number | Date | null | undefined) {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") {
    const millis = value < 1_000_000_000_000 ? value * 1000 : value;
    return new Date(millis).toISOString();
  }
  return null;
}

function ensureIsoString(value: number | Date | null | undefined): string {
  return toIsoString(value) ?? new Date().toISOString();
}
export type CampaignMatchRecord = {
  id: string;
  campaignId: string;
  patientId: string;
  eligibilityStatus: string;
  matchReason: string | null;
  matchedAt: string;
};
