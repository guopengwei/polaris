import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  ADMIN_CAMPAIGN_STATUSES,
  type AdminCampaignStatus,
} from "~/lib/constants/admin";
import { db } from "~/lib/database/db.server";
import {
  campaignExportJobs,
  dataCampaigns,
  dataExports,
  patientConsents,
  paymentBatches,
  paymentBatchItems,
  paymentRecords,
  rewardLedgerEntries,
  user,
} from "~/lib/database/schema";
import { en } from "~/lib/i18n/locales/en";
import type { AdminAuditEntry } from "~/lib/services/admin-audit.server";
import { getAdminAuditEntries } from "~/lib/services/admin-audit.server";
import {
  AUDIT_ACTIONS,
  AUDIT_RESOURCE_TYPES,
  createAuditEntries,
  createAuditEntry,
} from "~/lib/services/audit-log.server";
import {
  type CampaignExportQueueEnv,
  scheduleCampaignExport,
} from "~/lib/services/campaign-exports.server";
import { createPaymentBatchForCampaign } from "~/lib/services/payment-batches.server";

export { ADMIN_CAMPAIGN_STATUSES, type AdminCampaignStatus };

export type AdminCampaignSummary = {
  id: string;
  title: string;
  status: string;
  organizationName: string;
  requestorType: string | null;
  usageType: string | null;
  rewardAmountCents: number;
  rewardCurrency: string;
  rewardType: string | null;
  startDate: string;
  endDate: string | null;
  activeConsents: number;
  revokedConsents: number;
  pendingExports: number;
  pendingRewards: number;
  lastExportedAt: string | null;
};

export type AdminConsentRecord = {
  id: string;
  patientId: string;
  patientName: string | null;
  patientEmail: string | null;
  campaignId: string;
  campaignTitle: string;
  consentGiven: boolean;
  consentDate: string;
  revokedAt: string | null;
  revokeReason: string | null;
  lastUpdatedAt: string;
};

export type AdminExportJobRecord = {
  id: string;
  campaignId: string;
  campaignTitle: string;
  status: string;
  priority: string;
  recordCount: number | null;
  requestedBy: {
    id: string | null;
    name: string | null;
    email: string | null;
  };
  createdAt: string;
  startedAt: string | null;
  completedAt: string | null;
  errorCode: string | null;
  errorMessage: string | null;
};

export type AdminPaymentBatchRecord = {
  id: string;
  processor: string;
  status: string;
  itemCount: number;
  submittedBy: {
    id: string | null;
    name: string | null;
  };
  submittedAt: string | null;
  createdAt: string;
  metadata: Record<string, unknown> | null;
  notes: string | null;
};

export type AdminMarketplaceMetrics = {
  totalCampaigns: number;
  activeCampaigns: number;
  totalConsents: number;
  pendingExports: number;
  pendingPayouts: number;
};

export type AdminPlatformMetrics = {
  totalAccounts: number;
  patientAccounts: number;
  caregiverAccounts: number;
  restrictedAccounts: number;
};

export type AdminMarketplaceDashboard = {
  metrics: AdminMarketplaceMetrics;
  platformMetrics: AdminPlatformMetrics;
  campaigns: AdminCampaignSummary[];
  recentConsents: AdminConsentRecord[];
  exportJobs: AdminExportJobRecord[];
  paymentBatches: AdminPaymentBatchRecord[];
  auditEntries: AdminAuditEntry[];
};

export type AdminDashboardOptions = {
  campaignLimit?: number;
  consentLimit?: number;
  exportLimit?: number;
  batchLimit?: number;
  auditLimit?: number;
};

export class AdminMarketplaceActionError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "AdminMarketplaceActionError";
    this.statusCode = statusCode;
  }
}

type AdminMarketplaceErrorMessages = {
  invalidCampaignStatus: string;
  campaignNotFound: string;
  patientConsentRequired: string;
  noPendingRewards: string;
};

const DEFAULT_ADMIN_MARKETPLACE_MESSAGES: AdminMarketplaceErrorMessages =
  en.admin.dashboard.apiErrors;

const DEFAULT_CAMPAIGN_LIMIT = 8;
const DEFAULT_CONSENT_LIMIT = 8;
const DEFAULT_EXPORT_LIMIT = 8;
const DEFAULT_BATCH_LIMIT = 6;
const DEFAULT_AUDIT_LIMIT = 8;

export async function getAdminMarketplaceDashboard(
  options: AdminDashboardOptions = {},
): Promise<AdminMarketplaceDashboard> {
  const campaignLimit = options.campaignLimit ?? DEFAULT_CAMPAIGN_LIMIT;
  const consentLimit = options.consentLimit ?? DEFAULT_CONSENT_LIMIT;
  const exportLimit = options.exportLimit ?? DEFAULT_EXPORT_LIMIT;
  const batchLimit = options.batchLimit ?? DEFAULT_BATCH_LIMIT;
  const auditLimit = options.auditLimit ?? DEFAULT_AUDIT_LIMIT;

  const [
    campaigns,
    metrics,
    platformMetrics,
    consentTotals,
    exportTotals,
    payoutTotals,
  ] = await Promise.all([
    db.query.dataCampaigns.findMany({
      orderBy: (campaign, { desc: orderDesc }) => [
        orderDesc(campaign.updatedAt),
      ],
      limit: campaignLimit,
    }),
    fetchCampaignMetrics(),
    fetchPlatformMetrics(),
    fetchConsentTotals(),
    fetchPendingExportTotals(),
    fetchPendingPayoutTotals(),
  ]);

  const campaignIds = campaigns.map((campaign) => campaign.id);

  const [
    consentCounts,
    pendingExportCounts,
    pendingRewardCounts,
    lastExportRows,
    recentConsents,
    exportJobs,
    paymentBatchRows,
    auditResult,
  ] = await Promise.all([
    fetchConsentCounts(campaignIds),
    fetchPendingExportCounts(campaignIds),
    fetchPendingRewardCounts(campaignIds),
    fetchLastExportDates(campaignIds),
    fetchRecentConsents(consentLimit),
    fetchRecentExportJobs(exportLimit),
    fetchRecentPaymentBatches(batchLimit),
    getAdminAuditEntries({ limit: auditLimit }),
  ]);

  const consentMap = new Map(consentCounts.map((row) => [row.campaignId, row]));
  const pendingExportMap = new Map(
    pendingExportCounts.map((row) => [row.campaignId, row.pendingExports]),
  );
  const pendingRewardMap = new Map(
    pendingRewardCounts.map((row) => [row.campaignId, row.pendingRewards]),
  );
  const lastExportMap = new Map(
    lastExportRows.map((row) => [row.campaignId, row.lastExportedAt]),
  );

  const normalizedCampaigns: AdminCampaignSummary[] = campaigns.map(
    (campaign) => {
      const consentRow = consentMap.get(campaign.id);
      return {
        id: campaign.id,
        title: campaign.title,
        status: campaign.status ?? "draft",
        organizationName: campaign.organizationName,
        requestorType: campaign.requestorType ?? null,
        usageType: campaign.usageType ?? null,
        rewardAmountCents: campaign.rewardAmountCents ?? 0,
        rewardCurrency: campaign.rewardCurrency ?? "USD",
        rewardType: campaign.rewardType ?? null,
        startDate: ensureIsoString(campaign.startDate),
        endDate: toIsoString(campaign.endDate),
        activeConsents: consentRow?.activeConsents ?? 0,
        revokedConsents: consentRow?.revokedConsents ?? 0,
        pendingExports: pendingExportMap.get(campaign.id) ?? 0,
        pendingRewards: pendingRewardMap.get(campaign.id) ?? 0,
        lastExportedAt: toIsoString(lastExportMap.get(campaign.id)),
      };
    },
  );

  const normalizedConsents: AdminConsentRecord[] = recentConsents.map(
    (row) => ({
      id: row.id,
      patientId: row.patientId,
      patientName: row.patientName,
      patientEmail: row.patientEmail,
      campaignId: row.campaignId,
      campaignTitle: row.campaignTitle,
      consentGiven: Boolean(row.consentGiven),
      consentDate: ensureIsoString(row.consentDate),
      revokedAt: toIsoString(row.revokedAt),
      revokeReason: row.revokeReason ?? null,
      lastUpdatedAt: ensureIsoString(row.updatedAt),
    }),
  );

  const normalizedExportJobs: AdminExportJobRecord[] = exportJobs.map(
    (row) => ({
      id: row.id,
      campaignId: row.campaignId,
      campaignTitle: row.campaignTitle,
      status: row.status,
      priority: row.priority,
      recordCount: row.recordCount ?? null,
      requestedBy: {
        id: row.requestedById,
        name: row.requestedByName,
        email: row.requestedByEmail,
      },
      createdAt: ensureIsoString(row.createdAt),
      startedAt: toIsoString(row.startedAt),
      completedAt: toIsoString(row.completedAt),
      errorCode: row.errorCode ?? null,
      errorMessage: row.errorMessage ?? null,
    }),
  );

  const normalizedBatches: AdminPaymentBatchRecord[] = paymentBatchRows.map(
    (row) => ({
      id: row.id,
      processor: row.processor,
      status: row.status,
      itemCount: row.itemCount,
      submittedBy: {
        id: row.submittedBy,
        name: row.submittedByName,
      },
      submittedAt: toIsoString(row.submittedAt),
      createdAt: ensureIsoString(row.createdAt),
      metadata: safeParseJson<Record<string, unknown>>(row.metadata),
      notes: row.notes ?? null,
    }),
  );

  const metricsSummary: AdminMarketplaceMetrics = {
    totalCampaigns: metrics.totalCampaigns,
    activeCampaigns: metrics.activeCampaigns,
    totalConsents: consentTotals.totalConsents,
    pendingExports: exportTotals.pendingExports,
    pendingPayouts: payoutTotals.pendingPayouts,
  };

  return {
    metrics: metricsSummary,
    platformMetrics,
    campaigns: normalizedCampaigns,
    recentConsents: normalizedConsents,
    exportJobs: normalizedExportJobs,
    paymentBatches: normalizedBatches,
    auditEntries: auditResult.entries,
  };
}

async function fetchPlatformMetrics(): Promise<AdminPlatformMetrics> {
  const rows = await db
    .select({
      totalAccounts: sql<number>`count(*)`,
      patientAccounts: sql<number>`sum(CASE WHEN ${user.role} = 'patient' THEN 1 ELSE 0 END)`,
      caregiverAccounts: sql<number>`sum(CASE WHEN ${user.role} LIKE 'caregiver_%' THEN 1 ELSE 0 END)`,
      restrictedAccounts: sql<number>`sum(CASE WHEN ${user.banned} = 1 THEN 1 ELSE 0 END)`,
    })
    .from(user);
  const row = rows.at(0);
  return {
    totalAccounts: Number(row?.totalAccounts ?? 0),
    patientAccounts: Number(row?.patientAccounts ?? 0),
    caregiverAccounts: Number(row?.caregiverAccounts ?? 0),
    restrictedAccounts: Number(row?.restrictedAccounts ?? 0),
  };
}

export async function updateCampaignStatus(options: {
  campaignId: string;
  status: AdminCampaignStatus;
  actorId: string;
  notes?: string | null;
  messages?: AdminMarketplaceErrorMessages;
}) {
  const messages = options.messages ?? DEFAULT_ADMIN_MARKETPLACE_MESSAGES;
  if (!ADMIN_CAMPAIGN_STATUSES.includes(options.status)) {
    throw new AdminMarketplaceActionError(messages.invalidCampaignStatus);
  }

  const now = new Date();
  const updated = await db
    .update(dataCampaigns)
    .set({ status: options.status, updatedAt: now })
    .where(eq(dataCampaigns.id, options.campaignId))
    .returning({ id: dataCampaigns.id, title: dataCampaigns.title });

  if (updated.length === 0) {
    throw new AdminMarketplaceActionError(messages.campaignNotFound, 404);
  }

  await createAuditEntry({
    actorId: options.actorId,
    patientId: options.actorId,
    action: AUDIT_ACTIONS.UPDATED_CAMPAIGN_STATUS,
    resourceType: AUDIT_RESOURCE_TYPES.DATA_CAMPAIGN,
    resourceId: options.campaignId,
    metadata: {
      campaignTitle: updated.at(0)?.title,
      newStatus: options.status,
      notes: options.notes,
    },
  });

  return { campaignId: options.campaignId, status: options.status };
}

export async function requestAdminCampaignExport(options: {
  campaignId: string;
  patientId: string;
  actorId: string;
  env: CampaignExportQueueEnv;
  includeDocuments?: boolean;
  includeBiomarkers?: boolean;
  includeTimeline?: boolean;
  messages?: AdminMarketplaceErrorMessages;
  scheduleMessages?: Parameters<typeof scheduleCampaignExport>[2];
}) {
  const messages = options.messages ?? DEFAULT_ADMIN_MARKETPLACE_MESSAGES;
  const consent = await db.query.patientConsents.findFirst({
    where: and(
      eq(patientConsents.patientId, options.patientId),
      eq(patientConsents.campaignId, options.campaignId),
    ),
  });

  if (!consent || !consent.consentGiven) {
    throw new AdminMarketplaceActionError(messages.patientConsentRequired);
  }

  const includeDocuments = options.includeDocuments ?? true;
  const includeBiomarkers = options.includeBiomarkers ?? true;
  const includeTimeline = options.includeTimeline ?? true;

  const result = await scheduleCampaignExport(
    options.env,
    {
      patientId: options.patientId,
      campaignId: options.campaignId,
      requestedBy: options.actorId,
      includeDocuments,
      includeBiomarkers,
      includeTimeline,
      metadata: { initiatedBy: "admin", actorId: options.actorId },
    },
    options.scheduleMessages,
  );

  await createAuditEntry({
    actorId: options.actorId,
    patientId: options.patientId,
    action: AUDIT_ACTIONS.REQUESTED_CAMPAIGN_EXPORT,
    resourceType: AUDIT_RESOURCE_TYPES.DATA_CAMPAIGN,
    resourceId: options.campaignId,
    metadata: {
      initiatedBy: "admin",
      jobId: result.jobId,
      includeDocuments,
      includeBiomarkers,
      includeTimeline,
    },
  });

  return { jobId: result.jobId };
}

export async function queueCampaignPayout(options: {
  campaignId: string;
  actorId: string;
  processor?: string;
  queue?: Queue;
  messages?: AdminMarketplaceErrorMessages;
}) {
  const messages = options.messages ?? DEFAULT_ADMIN_MARKETPLACE_MESSAGES;
  const result = await createPaymentBatchForCampaign({
    campaignId: options.campaignId,
    submittedBy: options.actorId,
    processor: options.processor ?? "tango",
    queue: options.queue,
  });

  if (result.status === "noop" || !result.batchId) {
    throw new AdminMarketplaceActionError(messages.noPendingRewards);
  }

  const payments = await db
    .select({
      patientId: paymentRecords.patientId,
    })
    .from(paymentRecords)
    .where(eq(paymentRecords.batchId, result.batchId));

  if (payments.length > 0) {
    await createAuditEntries(
      payments.map((payment) => ({
        actorId: options.actorId,
        patientId: payment.patientId,
        action: AUDIT_ACTIONS.QUEUED_PAYMENT_BATCH,
        resourceType: AUDIT_RESOURCE_TYPES.DATA_CAMPAIGN,
        resourceId: options.campaignId,
        metadata: {
          batchId: result.batchId,
          itemCount: result.itemCount,
          queued: result.queued,
          processor: options.processor ?? "tango",
        },
      })),
    );
  }

  return result;
}

async function fetchCampaignMetrics() {
  const rows = await db
    .select({
      totalCampaigns: sql<number>`count(*)`,
      activeCampaigns: sql<number>`sum(CASE WHEN ${dataCampaigns.status} = 'active' THEN 1 ELSE 0 END)`,
    })
    .from(dataCampaigns);
  const row = rows.at(0);
  return {
    totalCampaigns: row?.totalCampaigns ?? 0,
    activeCampaigns: Number(row?.activeCampaigns ?? 0),
  };
}

async function fetchConsentTotals() {
  const rows = await db
    .select({
      totalConsents: sql<number>`sum(CASE WHEN ${patientConsents.consentGiven} = 1 THEN 1 ELSE 0 END)`,
    })
    .from(patientConsents);
  return { totalConsents: rows.at(0)?.totalConsents ?? 0 };
}

async function fetchPendingExportTotals() {
  const rows = await db
    .select({
      pendingExports: sql<number>`sum(CASE WHEN ${campaignExportJobs.status} IN ('queued','processing') THEN 1 ELSE 0 END)`,
    })
    .from(campaignExportJobs);
  return { pendingExports: rows.at(0)?.pendingExports ?? 0 };
}

async function fetchPendingPayoutTotals() {
  const rows = await db
    .select({
      pendingPayouts: sql<number>`count(*)`,
    })
    .from(rewardLedgerEntries)
    .where(eq(rewardLedgerEntries.status, "pending"));
  return { pendingPayouts: rows.at(0)?.pendingPayouts ?? 0 };
}

async function fetchConsentCounts(campaignIds: string[]) {
  if (campaignIds.length === 0) return [];
  const rows = await db
    .select({
      campaignId: patientConsents.campaignId,
      activeConsents: sql<number>`sum(CASE WHEN ${patientConsents.consentGiven} = 1 AND ${patientConsents.revokedAt} IS NULL THEN 1 ELSE 0 END)`,
      revokedConsents: sql<number>`sum(CASE WHEN ${patientConsents.revokedAt} IS NOT NULL THEN 1 ELSE 0 END)`,
    })
    .from(patientConsents)
    .where(inArray(patientConsents.campaignId, campaignIds))
    .groupBy(patientConsents.campaignId);
  return rows.map((row) => ({
    campaignId: row.campaignId,
    activeConsents: Number(row.activeConsents ?? 0),
    revokedConsents: Number(row.revokedConsents ?? 0),
  }));
}

async function fetchPendingExportCounts(campaignIds: string[]) {
  if (campaignIds.length === 0) return [];
  const rows = await db
    .select({
      campaignId: campaignExportJobs.campaignId,
      pendingExports: sql<number>`sum(CASE WHEN ${campaignExportJobs.status} IN ('queued','processing') THEN 1 ELSE 0 END)`,
    })
    .from(campaignExportJobs)
    .where(inArray(campaignExportJobs.campaignId, campaignIds))
    .groupBy(campaignExportJobs.campaignId);
  return rows.map((row) => ({
    campaignId: row.campaignId,
    pendingExports: Number(row.pendingExports ?? 0),
  }));
}

async function fetchPendingRewardCounts(campaignIds: string[]) {
  if (campaignIds.length === 0) return [];
  const rows = await db
    .select({
      campaignId: rewardLedgerEntries.campaignId,
      pendingRewards: sql<number>`count(*)`,
    })
    .from(rewardLedgerEntries)
    .where(
      and(
        inArray(rewardLedgerEntries.campaignId, campaignIds),
        eq(rewardLedgerEntries.status, "pending"),
      ),
    )
    .groupBy(rewardLedgerEntries.campaignId);
  return rows.map((row) => ({
    campaignId: row.campaignId,
    pendingRewards: Number(row.pendingRewards ?? 0),
  }));
}

async function fetchLastExportDates(campaignIds: string[]) {
  if (campaignIds.length === 0) return [];
  const rows = await db
    .select({
      campaignId: dataExports.campaignId,
      lastExportedAt: sql<Date | null>`MAX(${dataExports.exportDate})`,
    })
    .from(dataExports)
    .where(inArray(dataExports.campaignId, campaignIds))
    .groupBy(dataExports.campaignId);
  return rows;
}

async function fetchRecentConsents(limit: number) {
  return db
    .select({
      id: patientConsents.id,
      patientId: patientConsents.patientId,
      patientName: user.name,
      patientEmail: user.email,
      campaignId: patientConsents.campaignId,
      campaignTitle: dataCampaigns.title,
      consentGiven: patientConsents.consentGiven,
      consentDate: patientConsents.consentDate,
      revokedAt: patientConsents.revokedAt,
      revokeReason: patientConsents.revokeReason,
      updatedAt: patientConsents.updatedAt,
    })
    .from(patientConsents)
    .innerJoin(user, eq(patientConsents.patientId, user.id))
    .innerJoin(dataCampaigns, eq(patientConsents.campaignId, dataCampaigns.id))
    .orderBy(desc(patientConsents.updatedAt))
    .limit(limit);
}

async function fetchRecentExportJobs(limit: number) {
  return db
    .select({
      id: campaignExportJobs.id,
      campaignId: campaignExportJobs.campaignId,
      campaignTitle: dataCampaigns.title,
      status: campaignExportJobs.status,
      priority: campaignExportJobs.priority,
      recordCount: campaignExportJobs.recordCount,
      requestedById: campaignExportJobs.requestedBy,
      requestedByName: user.name,
      requestedByEmail: user.email,
      createdAt: campaignExportJobs.createdAt,
      startedAt: campaignExportJobs.startedAt,
      completedAt: campaignExportJobs.completedAt,
      errorCode: campaignExportJobs.errorCode,
      errorMessage: campaignExportJobs.errorMessage,
    })
    .from(campaignExportJobs)
    .innerJoin(
      dataCampaigns,
      eq(campaignExportJobs.campaignId, dataCampaigns.id),
    )
    .leftJoin(user, eq(campaignExportJobs.requestedBy, user.id))
    .orderBy(desc(campaignExportJobs.createdAt))
    .limit(limit);
}

async function fetchRecentPaymentBatches(limit: number) {
  const batches = await db
    .select({
      id: paymentBatches.id,
      processor: paymentBatches.processor,
      status: paymentBatches.status,
      submittedBy: paymentBatches.submittedBy,
      submittedByName: user.name,
      submittedAt: paymentBatches.submittedAt,
      createdAt: paymentBatches.createdAt,
      metadata: paymentBatches.metadata,
      notes: paymentBatches.notes,
    })
    .from(paymentBatches)
    .leftJoin(user, eq(paymentBatches.submittedBy, user.id))
    .orderBy(desc(paymentBatches.createdAt))
    .limit(limit);

  if (batches.length === 0) return [];

  const batchIds = batches.map((batch) => batch.id);
  const itemCounts = await db
    .select({
      batchId: paymentBatchItems.batchId,
      itemCount: sql<number>`count(*)`,
    })
    .from(paymentBatchItems)
    .where(inArray(paymentBatchItems.batchId, batchIds))
    .groupBy(paymentBatchItems.batchId);

  const countMap = new Map(
    itemCounts.map((row) => [row.batchId, Number(row.itemCount ?? 0)]),
  );

  return batches.map((batch) => ({
    ...batch,
    itemCount: countMap.get(batch.id) ?? 0,
  }));
}

function toIsoString(value: Date | string | number | null | undefined) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") {
    const millis = value < 1_000_000_000_000 ? value * 1000 : value;
    return new Date(millis).toISOString();
  }
  if (typeof value === "string") {
    return new Date(value).toISOString();
  }
  return null;
}

function ensureIsoString(value: Date | string | number | null | undefined) {
  return toIsoString(value) ?? new Date().toISOString();
}

function safeParseJson<T>(value: string | null | undefined): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}
