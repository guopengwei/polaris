import { getRuntimeEnv } from "@workers/shared/bindings";
import { and, count, desc, eq, inArray, sql } from "drizzle-orm";
import { nanoid } from "nanoid";

import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import {
  campaignMatches,
  dataCampaigns,
  dataExports,
  patientConsents,
  paymentBatches,
  paymentBatchItems,
  rewardLedgerEntries,
} from "~/lib/database/schema";
import { en } from "~/lib/i18n/locales/en";
import { MarketplaceActionError } from "~/lib/services/errors";
import {
  canonicalJsonStringify,
  exportPolicy,
} from "./research-consent-contract.server";

type CampaignRecord = Awaited<
  ReturnType<typeof db.query.dataCampaigns.findMany>
>[number];
type ConsentRecord = Awaited<
  ReturnType<typeof db.query.patientConsents.findMany>
>[number];
type LedgerRecord = Awaited<
  ReturnType<typeof db.query.rewardLedgerEntries.findMany>
>[number];
const exportHistoryColumns = {
  id: true,
  campaignId: true,
  exportDate: true,
  dataTypes: true,
  recordCount: true,
  exportFormat: true,
  downloadUrl: true,
  urlExpiresAt: true,
  paymentStatus: true,
  paymentReference: true,
} as const;
type ExportRecord = Pick<
  typeof dataExports.$inferSelect,
  keyof typeof exportHistoryColumns
>;

export type DataCampaign = {
  id: string;
  title: string;
  description: string | null;
  rewardType: string | null;
  rewardValue: number;
  rewardCurrency: string;
  purpose: string | null;
  requestorType: string;
  usageType: string;
  termsVersion: string;
  offerToken: string | null;
  status: string;
  organizationName: string | null;
  createdAt: string;
  cohortDescription: string | null;
};

export type CampaignConsent = {
  revision: string;
  id: string;
  campaignId: string;
  consentGiven: boolean;
  consentDate: string | null;
  revokedAt: string | null;
  revokeReason: string | null;
  receiptHash: string | null;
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
  settledCompensation: { currency: string; amountCents: number }[];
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
  commandId: string;
  observedRevision: string;
  offerToken?: string | null;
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
  const [
    campaigns,
    consents,
    rewards,
    settledCompensation,
    exports,
    matches,
    batches,
  ] = await Promise.all([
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
    db
      .select({
        currency: sql<string>`upper(${rewardLedgerEntries.currency})`,
        amountCents: sql<number>`sum(${rewardLedgerEntries.amountCents})`,
      })
      .from(rewardLedgerEntries)
      .where(
        and(
          eq(rewardLedgerEntries.patientId, patientId),
          inArray(rewardLedgerEntries.status, [
            "completed",
            "paid",
            "reconciled",
          ]),
        ),
      )
      .groupBy(sql`upper(${rewardLedgerEntries.currency})`)
      .orderBy(sql`upper(${rewardLedgerEntries.currency})`),
    db.query.dataExports.findMany({
      columns: exportHistoryColumns,
      where: eq(dataExports.patientId, patientId),
      orderBy: (entry, { desc: orderDesc }) => [orderDesc(entry.exportDate)],
    }),
    db.query.campaignMatches.findMany({
      where: eq(campaignMatches.patientId, patientId),
    }),
    db
      .select({
        id: paymentBatches.id,
        status: paymentBatches.status,
        processor: paymentBatches.processor,
        submittedAt: paymentBatches.submittedAt,
        itemCount: count(),
      })
      .from(rewardLedgerEntries)
      .innerJoin(
        paymentBatchItems,
        eq(paymentBatchItems.ledgerEntryId, rewardLedgerEntries.id),
      )
      .innerJoin(
        paymentBatches,
        eq(paymentBatches.id, paymentBatchItems.batchId),
      )
      .where(eq(rewardLedgerEntries.patientId, patientId))
      .groupBy(paymentBatches.id)
      .orderBy(desc(paymentBatches.createdAt), desc(paymentBatches.id))
      .limit(10),
  ]);

  const normalizedCampaigns = await Promise.all(
    campaigns.map((campaign) =>
      normalizeCampaign(campaign, patientId, {
        titleFallback: campaignTitleFallback,
      }),
    ),
  );
  const consentMap = consents.map(normalizeConsent);
  const rewardEntries = rewards.map(normalizeRewardEntry);
  const exportEntries = exports.map(normalizeExportEntry);

  const matchEntries = matches.map(normalizeMatch);
  const paymentSummaries = batches.map((batch) => ({
    ...batch,
    submittedAt: toIsoString(batch.submittedAt),
  }));

  return {
    campaigns: normalizedCampaigns,
    consents: consentMap,
    rewards: rewardEntries,
    settledCompensation,
    exports: exportEntries,
    matches: matchEntries,
    paymentBatches: paymentSummaries,
  };
}

export async function toggleCampaignConsent(
  input: ToggleConsentInput,
): Promise<CampaignConsent> {
  const message = (input.messages ?? DEFAULT_CONSENT_ERROR_MESSAGES)
    .consentChangeNotConfirmed;
  if (input.actorId !== input.patientId)
    throw new MarketplaceActionError(message, 403);
  if (
    !input.observedRevision ||
    !input.commandId ||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      input.commandId,
    )
  )
    throw new MarketplaceActionError(message, 400);
  const commandHash = await sha256Hex(
    canonicalJsonStringify({
      actorId: input.actorId,
      patientId: input.patientId,
      campaignId: input.campaignId,
      observedRevision: input.observedRevision,
      offerToken: input.consentGiven ? input.offerToken : null,
      consentGiven: input.consentGiven,
      revokeReason: input.revokeReason ?? null,
      metadata: input.metadata ?? null,
      payloadHash: input.payloadHash,
    }),
  );
  // A conflict never grants permission to rebase a command onto a newer receipt.
  const committed = await commitConsentChange(
    input,
    input.commandId,
    commandHash,
  );
  if (committed) return committed;
  const replay = await db.query.patientConsents.findFirst({
    where: and(
      eq(patientConsents.patientId, input.patientId),
      eq(patientConsents.campaignId, input.campaignId),
    ),
  });
  const state = safeParseJson<Record<string, unknown>>(replay?.metadata);
  if (
    replay &&
    state?.polarisConsentRevision === input.commandId &&
    state?.polarisConsentCommandHash === commandHash &&
    replay.consentGiven === input.consentGiven &&
    Boolean(replay.revokedAt) === !input.consentGiven
  )
    return normalizeConsent(replay);
  throw new MarketplaceActionError(message, 409);
}

async function commitConsentChange(
  {
    patientId,
    actorId,
    campaignId,
    consentGiven,
    observedRevision,
    offerToken,
    messages = DEFAULT_CONSENT_ERROR_MESSAGES,
    payloadHash,
    metadata,
    revokeReason,
    ipAddress,
    userAgent,
  }: ToggleConsentInput,
  transitionId: string,
  commandHash: string,
): Promise<CampaignConsent | null> {
  const now = new Date();

  const campaign = await db.query.dataCampaigns.findFirst({
    where: eq(dataCampaigns.id, campaignId),
  });
  if (!campaign) {
    throw new MarketplaceActionError(messages.campaignNotFound, 404);
  }
  if (consentGiven && campaign.status !== "active") {
    throw new MarketplaceActionError(
      messages.campaignNotAcceptingResponses,
      409,
    );
  }

  const existing = await db.query.patientConsents.findFirst({
    where: and(
      eq(patientConsents.patientId, patientId),
      eq(patientConsents.campaignId, campaignId),
    ),
  });

  if ((existing ? consentRevision(existing) : "new") !== observedRevision)
    return null;
  // An already-active grant cannot create another revision ahead of a withdrawal.
  if (consentGiven && existing?.consentGiven && !existing.revokedAt)
    return null;
  if (!existing && !consentGiven && campaign.status !== "active") {
    throw new MarketplaceActionError(
      messages.campaignNotAcceptingResponses,
      409,
    );
  }
  const consentId = existing?.id ?? nanoid();

  const offer = projectOffer(campaign);
  // Withdrawal remains possible even if the offer or signing key has changed.
  if (
    consentGiven &&
    (!offerToken || offerToken !== (await signOffer(patientId, offer)))
  )
    throw new MarketplaceActionError(messages.consentChangeNotConfirmed, 409);
  const receipt: ConsentReceipt = {
    ...offer,
    consentId,
    consentGiven,
    effectiveAt: now.toISOString(),
    ...(consentGiven
      ? { offerDigest: await sha256Hex(canonicalJsonStringify(offer)) }
      : {}),
  };
  const receiptHash = await sha256Hex(canonicalJsonStringify(receipt));

  const updatedPayloadHash =
    payloadHash === undefined ? (existing?.payloadHash ?? null) : payloadHash;
  const serializedMetadata = mergeConsentMetadata({
    existingMetadataRaw: existing?.metadata ?? null,
    providedMetadata: {
      ...metadata,
      polarisConsentRevision: transitionId,
      polarisConsentCommandHash: commandHash,
    },
    receipt,
    receiptHash,
  });

  // The event trigger applies the receipt, cancellation and audit in this statement.
  // Compare the observed revision so an overlapping request cannot replace a newer receipt.
  const expectedState = existing
    ? sql`EXISTS (SELECT 1 FROM patient_consents WHERE id = ${consentId}
        AND patient_id=${patientId} AND campaign_id=${campaignId} AND revoked_at IS ${existing.revokedAt ? Math.floor(existing.revokedAt.getTime() / 1000) : null}
        AND consent_given = ${Number(existing.consentGiven)} AND metadata IS ${existing.metadata})`
    : sql`NOT EXISTS (SELECT 1 FROM patient_consents WHERE patient_id = ${patientId} AND campaign_id = ${campaignId})`;
  const payload = JSON.stringify({
    transitionVersion: 1,
    patientId,
    campaignId,
    actorId,
    consentGiven,
    previousConsent: existing?.consentGiven ?? null,
    revokeReason: consentGiven ? null : (revokeReason ?? null),
    receiptHash,
    metadata,
    ipAddress,
    userAgent,
    consent: {
      metadata: JSON.parse(serializedMetadata),
      payloadHash: updatedPayloadHash,
      formVersion: campaign.dataSnapshotVersion ?? "v1",
    },
  });
  const persisted = await db.get<{ id: string }>(sql`
    INSERT INTO consent_events (id, consent_id, event_type, payload, created_at)
    SELECT ${transitionId}, ${consentId}, ${consentGiven ? "consent_granted" : "consent_revoked"},
      json_set(${payload}, '$.canceledExportJobs', (SELECT COUNT(*) FROM campaign_export_jobs
        WHERE ${Number(!consentGiven)} AND patient_id = ${patientId} AND campaign_id = ${campaignId}
        AND status IN ('queued','processing'))), ${Math.floor(now.getTime() / 1000)}
    WHERE ${expectedState}
      AND NOT EXISTS (SELECT 1 FROM consent_events WHERE id=${transitionId})
      AND EXISTS (SELECT 1 FROM data_campaigns WHERE id = ${campaignId}
        AND ((status='active' AND title IS ${campaign.title} AND description IS ${campaign.description} AND organization_name IS ${campaign.organizationName}
          AND requestor_type IS ${campaign.requestorType} AND usage_type IS ${campaign.usageType} AND purpose IS ${campaign.purpose}
          AND data_snapshot_version IS ${campaign.dataSnapshotVersion} AND reward_type IS ${campaign.rewardType}
          AND reward_amount_cents IS ${campaign.rewardAmountCents} AND reward_currency IS ${campaign.rewardCurrency})
          OR ${Number(!consentGiven && !!existing)}))
    RETURNING id`);
  if (!persisted) return null;

  const effectiveAt = new Date(
    Math.floor(now.getTime() / 1000) * 1000,
  ).toISOString();
  return {
    id: consentId,
    revision: transitionId,
    campaignId,
    consentGiven,
    consentDate: effectiveAt,
    revokedAt: consentGiven ? null : effectiveAt,
    revokeReason: consentGiven ? null : (revokeReason ?? null),
    receiptHash,
  };
}

async function signOffer(
  patientId: string,
  offer: ReturnType<typeof projectOffer>,
) {
  const secret = getRuntimeEnv().BETTER_AUTH_SECRET;
  if (!secret) return null;
  const utf8 = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    utf8.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await sha256Hex(canonicalJsonStringify(offer));
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    utf8.encode(
      canonicalJsonStringify(["research-offer:v1", patientId, digest]),
    ),
  );
  return Array.from(new Uint8Array(signature), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}

async function normalizeCampaign(
  campaign: CampaignRecord,
  patientId: string,
  copy: { titleFallback: string },
): Promise<DataCampaign> {
  const offer = projectOffer(campaign);
  const metadata = safeParseJson<Record<string, unknown>>(campaign.metadata);
  return {
    ...offer.campaign,
    title: offer.campaign.title ?? copy.titleFallback,
    rewardType: offer.compensation.rewardType,
    rewardValue: offer.compensation.amountCents,
    rewardCurrency: offer.compensation.currency,
    termsVersion: offer.termsVersion,
    offerToken:
      campaign.status === "active" ? await signOffer(patientId, offer) : null,
    status: campaign.status,
    createdAt: ensureIsoString(campaign.createdAt),
    cohortDescription:
      typeof metadata?.cohortDescription === "string"
        ? metadata.cohortDescription
        : null,
  };
}

export function consentRevision(
  consent: Pick<ConsentRecord, "id" | "metadata">,
) {
  const revision = safeParseJson<Record<string, unknown>>(
    consent.metadata,
  )?.polarisConsentRevision;
  return typeof revision === "string" && revision
    ? revision
    : `legacy:${consent.id}`;
}

function normalizeConsent(consent: ConsentRecord): CampaignConsent {
  const { metadataHash } = extractConsentReceiptFromMetadata(
    consent.metadata ?? null,
  );
  return {
    id: consent.id,
    revision: consentRevision(consent),
    campaignId: consent.campaignId,
    consentGiven: Boolean(consent.consentGiven) && !consent.revokedAt,
    consentDate: toIsoString(consent.consentDate),
    revokedAt: toIsoString(consent.revokedAt),
    revokeReason: consent.revokeReason ?? null,
    receiptHash: metadataHash,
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

export type ConsentReceipt = {
  version: 1;
  consentId: string;
  offerDigest?: string;
  campaign: {
    description?: string;
    id: string;
    title: string;
    organizationName: string;
    requestorType: string;
    usageType: string;
    purpose: string | null;
  };
  consentGiven: boolean;
  effectiveAt: string;
  termsVersion: string;
  compensation: {
    model: "per_export";
    amountCents: number;
    currency: string;
    rewardType: string;
  };
  dataUse: {
    sponsorUse: string[];
    polarisInternalUse: string[];
    prohibited: string[];
  };
  deidentification: {
    policyVersion: string;
    techniques: string[];
  };
  revocation: {
    effect: "immediate";
    cancelsQueuedExports: boolean;
  };
  retention: "indefinite";
};

export type ConsentReceiptIntegrity = {
  storedHash: string | null;
  metadataHash: string | null;
  computedHash: string | null;
  verified: boolean;
};

export type ConsentReceiptDetails = {
  consentId: string;
  patientId: string;
  campaignId: string;
  consentGiven: boolean;
  consentDate: string;
  revokedAt: string | null;
  revokeReason: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  receipt: ConsentReceipt | null;
  integrity: ConsentReceiptIntegrity;
};

export async function getConsentReceiptDetailsForPatient(
  patientId: string,
  consentId: string,
): Promise<ConsentReceiptDetails | null> {
  const consent = await db.query.patientConsents.findFirst({
    where: and(
      eq(patientConsents.id, consentId),
      eq(patientConsents.patientId, patientId),
    ),
  });

  if (!consent) {
    return null;
  }

  return buildConsentReceiptDetails(consent);
}

export async function getConsentReceiptDetailsById(
  consentId: string,
): Promise<ConsentReceiptDetails | null> {
  const consent = await db.query.patientConsents.findFirst({
    where: eq(patientConsents.id, consentId),
  });

  if (!consent) {
    return null;
  }

  return buildConsentReceiptDetails(consent);
}

async function buildConsentReceiptDetails(
  consent: typeof patientConsents.$inferSelect,
): Promise<ConsentReceiptDetails> {
  const { receipt, metadataHash } = extractConsentReceiptFromMetadata(
    consent.metadata ?? null,
  );
  const computedHash = receipt
    ? await sha256Hex(canonicalJsonStringify(receipt))
    : null;
  const storedHash = metadataHash ?? null;

  return {
    consentId: consent.id,
    patientId: consent.patientId,
    campaignId: consent.campaignId,
    consentGiven: Boolean(consent.consentGiven) && !consent.revokedAt,
    consentDate: ensureIsoString(consent.consentDate),
    revokedAt: toIsoString(consent.revokedAt),
    revokeReason: consent.revokeReason ?? null,
    ipAddress: consent.ipAddress ?? null,
    userAgent: consent.userAgent ?? null,
    receipt,
    integrity: {
      storedHash,
      metadataHash,
      computedHash,
      verified: Boolean(
        storedHash && computedHash && storedHash === computedHash,
      ),
    },
  };
}

function extractConsentReceiptFromMetadata(metadataRaw: string | null): {
  receipt: ConsentReceipt | null;
  metadataHash: string | null;
} {
  const parsed = safeParseJson<Record<string, unknown>>(metadataRaw) ?? null;
  const receiptCandidate = parsed?.polarisConsentReceipt ?? null;
  const receipt = isConsentReceipt(receiptCandidate) ? receiptCandidate : null;
  const metadataHash =
    typeof parsed?.polarisConsentReceiptHash === "string"
      ? parsed.polarisConsentReceiptHash
      : null;
  return { receipt, metadataHash };
}

function isConsentReceipt(value: unknown): value is ConsentReceipt {
  if (!value || typeof value !== "object") {
    return false;
  }

  const record = value as Record<string, unknown>;
  if (record.version !== 1) {
    return false;
  }
  if (typeof record.consentId !== "string") {
    return false;
  }

  const campaign = record.campaign;
  if (!campaign || typeof campaign !== "object") {
    return false;
  }
  const campaignRecord = campaign as Record<string, unknown>;
  if (typeof campaignRecord.id !== "string") {
    return false;
  }

  return true;
}

function projectOffer(campaign: CampaignRecord) {
  return {
    version: 1,
    campaign: {
      id: campaign.id,
      title: campaign.title,
      description: campaign.description,
      organizationName: campaign.organizationName,
      requestorType: campaign.requestorType ?? "academic",
      usageType: campaign.usageType ?? "research",
      purpose: campaign.purpose ?? null,
    },
    termsVersion: campaign.dataSnapshotVersion ?? "v1",
    compensation: {
      model: "per_export",
      amountCents: campaign.rewardAmountCents ?? 0,
      currency: campaign.rewardCurrency ?? "USD",
      rewardType: campaign.rewardType ?? "unknown",
    },
    dataUse: {
      sponsorUse: ["approved_rnd"],
      polarisInternalUse: ["platform_operation", "internal_model_training"],
      prohibited: ["marketing", "third_party_ai_training"],
    },
    deidentification: exportPolicy,
    revocation: {
      effect: "immediate",
      cancelsQueuedExports: true,
    },
    retention: "indefinite",
  } satisfies Omit<
    ConsentReceipt,
    "consentId" | "consentGiven" | "effectiveAt"
  >;
}

function mergeConsentMetadata(input: {
  existingMetadataRaw: string | null;
  providedMetadata: Record<string, unknown> | null;
  receipt: ConsentReceipt;
  receiptHash: string;
}): string {
  const existingParsed =
    safeParseJson<Record<string, unknown>>(input.existingMetadataRaw) ?? null;

  const output: Record<string, unknown> = {
    ...(existingParsed ?? {}),
    ...(input.providedMetadata ?? {}),
    polarisConsentReceipt: input.receipt,
    polarisConsentReceiptHash: input.receiptHash,
  };

  if (
    input.existingMetadataRaw &&
    existingParsed == null &&
    output.polarisLegacyMetadataRaw == null
  ) {
    output.polarisLegacyMetadataRaw = input.existingMetadataRaw;
  }

  return JSON.stringify(output);
}

export type CampaignMatchRecord = {
  id: string;
  campaignId: string;
  patientId: string;
  eligibilityStatus: string;
  matchReason: string | null;
  matchedAt: string;
};
