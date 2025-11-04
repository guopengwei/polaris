import { eq, inArray } from "drizzle-orm";

import { db } from "~/lib/database/db.server";
import {
  campaignMatches,
  dataExports,
  patientConsents,
  paymentBatchItems,
  rewardLedgerEntries,
} from "~/lib/database/schema";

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
  paymentStatus: string;
  paymentReference: string | null;
};

export type MarketplaceSnapshot = {
  campaigns: DataCampaign[];
  consents: CampaignConsent[];
  rewards: RewardLedgerEntry[];
  exports: DataExportRecord[];
  matches: number;
  paymentBatches: Array<{
    id: string;
    status: string;
    processor: string;
    submittedAt: string | null;
    itemCount: number;
  }>;
};

export async function getMarketplaceSnapshot(
  patientId: string,
): Promise<MarketplaceSnapshot> {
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

  const normalizedCampaigns = campaigns.map(normalizeCampaign);
  const consentMap = consents.map(normalizeConsent);
  const rewardEntries = rewards.map(normalizeRewardEntry);
  const exportEntries = exports.map(normalizeExportEntry);

  const matchesCount = matches.length;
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
    matches: matchesCount,
    paymentBatches: paymentSummaries,
  };
}

function normalizeCampaign(campaign: CampaignRecord): DataCampaign {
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
    title: campaign.title ?? "Untitled campaign",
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
    paymentStatus: entry.paymentStatus,
    paymentReference: entry.paymentReference ?? null,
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
