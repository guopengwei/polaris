import {
  assertCampaignExportMessage,
  type CampaignExportQueueMessage,
  createCampaignExportQueueMessage,
  enqueueCampaignExportMessage,
} from "@workers/shared/queues";
import { and, eq, isNull, lt, lte, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import { sha256Hex } from "~/lib/crypto/hash";
import { db } from "~/lib/database/db.server";
import type * as schema from "~/lib/database/schema";
import { campaignExportJobs, patientConsents } from "~/lib/database/schema";
import { en } from "~/lib/i18n/locales/en";
import { consentRevision } from "~/lib/services/data-marketplace.server";

export type CampaignExportQueueEnv = {
  CAMPAIGN_EXPORT_QUEUE?: Queue;
  RESEARCH_EXPORT_RELEASE_APPROVED?: string;
};

type ScheduleCampaignExportOptions = {
  patientId: string;
  campaignId: string;
  requestedBy: string;
  includeDocuments?: boolean;
  includeBiomarkers?: boolean;
  includeTimeline?: boolean;
  priority?: "standard" | "urgent";
  operationId: string;
  observedConsentRevision: string;
  initiatedBy: "patient" | "support" | "admin";
};

export class CampaignExportScheduleError extends Error {
  constructor(
    message: string,
    public statusCode = 400,
  ) {
    super(message);
    this.name = "CampaignExportScheduleError";
  }
}

export type CampaignExportScheduleMessages = {
  queueNotConfigured: string;
  releaseNotApproved: string;
  sectionRequired: string;
  startFailed: string;
  consentChanged?: string;
};

const DEFAULT_SCHEDULE_MESSAGES: CampaignExportScheduleMessages =
  en.dashboard.marketplace.toasts.exports;

export async function scheduleCampaignExport(
  env: CampaignExportQueueEnv,
  options: ScheduleCampaignExportOptions,
  messages: CampaignExportScheduleMessages = DEFAULT_SCHEDULE_MESSAGES,
) {
  if (env.RESEARCH_EXPORT_RELEASE_APPROVED?.trim().toLowerCase() !== "true") {
    throw new CampaignExportScheduleError(messages.releaseNotApproved, 503);
  }

  if (!env.CAMPAIGN_EXPORT_QUEUE) {
    throw new CampaignExportScheduleError(messages.queueNotConfigured, 500);
  }

  const includeDocuments = options.includeDocuments ?? true;
  const includeBiomarkers = options.includeBiomarkers ?? true;
  const includeTimeline = options.includeTimeline ?? true;

  if (!includeDocuments && !includeBiomarkers && !includeTimeline) {
    throw new CampaignExportScheduleError(messages.sectionRequired);
  }

  const {
    campaignId,
    patientId,
    requestedBy,
    operationId,
    observedConsentRevision,
    initiatedBy,
    priority = "standard",
  } = options;
  if (
    !/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(
      operationId,
    ) ||
    !observedConsentRevision ||
    observedConsentRevision.length > 200
  ) {
    throw new CampaignExportScheduleError(messages.startFailed, 400);
  }
  const [jobId, binding] = await Promise.all([
    sha256Hex(
      JSON.stringify(["research-export-id:v1", operationId.toLowerCase()]),
    ),
    sha256Hex(
      JSON.stringify([
        "research-export-binding:v1",
        patientId,
        requestedBy,
        campaignId,
        observedConsentRevision,
        includeDocuments,
        includeBiomarkers,
        includeTimeline,
        priority,
        initiatedBy,
      ]),
    ),
  ]);
  const getReceipt = () =>
    db.query.campaignExportJobs.findFirst({
      columns: {
        id: true,
        requestBinding: true,
        patientId: true,
        requestedBy: true,
      },
      where: eq(campaignExportJobs.id, jobId),
    });
  const readReceipt = (receipt: Awaited<ReturnType<typeof getReceipt>>) => {
    if (
      !receipt ||
      receipt.requestBinding !== binding ||
      receipt.patientId !== patientId ||
      receipt.requestedBy !== requestedBy
    ) {
      throw new CampaignExportScheduleError(
        messages.consentChanged ?? messages.startFailed,
        409,
      );
    }
  };
  const existing = await getReceipt();
  if (existing) {
    readReceipt(existing);
    return { jobId };
  }
  const consent = await db.query.patientConsents.findFirst({
    where: and(
      eq(patientConsents.patientId, patientId),
      eq(patientConsents.campaignId, campaignId),
      eq(patientConsents.consentGiven, true),
      isNull(patientConsents.revokedAt),
    ),
  });
  if (!consent || consentRevision(consent) !== observedConsentRevision) {
    throw new CampaignExportScheduleError(
      messages.consentChanged ?? messages.startFailed,
      409,
    );
  }

  const now = new Date();
  const timestamp = Math.floor(now.getTime() / 1000);
  const message = createCampaignExportQueueMessage({
    jobId,
    patientId,
    campaignId,
    requestedBy,
    includeDocuments,
    includeBiomarkers,
    includeTimeline,
    metadata: { consentRevision: observedConsentRevision, initiatedBy },
  });
  // Audit belongs to the admission statement. An interrupted readback can safely
  // be retried by operation ID without opening a second job.
  const admitted = await db.get<{ id: string }>(sql`
    INSERT INTO campaign_export_jobs(id,campaign_id,patient_id,requested_by,status,priority,
      payload,request_binding,created_at,updated_at)
    SELECT ${jobId},${campaignId},${patientId},${requestedBy},'queued',${priority},
      ${JSON.stringify(message)},${binding},${timestamp},${timestamp}
    FROM patient_consents
    WHERE id=${consent.id} AND consent_given=1 AND revoked_at IS NULL
      AND metadata IS ${consent.metadata}
      AND EXISTS (SELECT 1 FROM sqlite_master WHERE type='trigger' AND name='audit_research_export_request')
    ON CONFLICT(id) DO NOTHING RETURNING id`);
  if (!admitted) {
    readReceipt(await getReceipt());
    return { jobId };
  }

  // Once admitted, dispatch is best-effort. The durable scan handles an
  // uncertain enqueue or its acknowledgement; never relabel an accepted job
  // as failed on a transport exception.
  await dispatchCampaignExportJob(
    db,
    env.CAMPAIGN_EXPORT_QUEUE,
    jobId,
    now,
  ).catch(() => undefined);

  return { jobId };
}

type CampaignExportDispatchResult =
  | "enqueued"
  | "pending_recovery"
  | "skipped"
  | "failed";

async function dispatchCampaignExportJob(
  database: DrizzleD1Database<typeof schema>,
  queue: Queue,
  jobId: string,
  now = new Date(),
): Promise<CampaignExportDispatchResult> {
  const [job] = await database
    .select({
      status: campaignExportJobs.status,
      payload: campaignExportJobs.payload,
      queueEnqueuedAt: campaignExportJobs.queueEnqueuedAt,
    })
    .from(campaignExportJobs)
    .where(eq(campaignExportJobs.id, jobId))
    .limit(1);
  // A consumer or cancellation can win after the recovery scan.
  if (job?.status !== "queued") return "skipped";
  if (job.queueEnqueuedAt) return "enqueued";
  let message: CampaignExportQueueMessage;
  try {
    message = assertCampaignExportMessage(JSON.parse(job.payload ?? ""));
  } catch {
    // Legacy rows may predate durable payloads. Never invent export scope or
    // let an unrecoverable row abort the rest of the scheduled batch.
    const failed = await database
      .update(campaignExportJobs)
      .set({
        status: "failed",
        errorCode: "QUEUE_PAYLOAD_INVALID",
        errorMessage: "Saved export request is missing or invalid.",
        lastDispatchError: "queue_payload_invalid",
        completedAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(campaignExportJobs.id, jobId),
          eq(campaignExportJobs.status, "queued"),
          isNull(campaignExportJobs.queueEnqueuedAt),
          job.payload === null
            ? isNull(campaignExportJobs.payload)
            : eq(campaignExportJobs.payload, job.payload),
        ),
      )
      .returning({ id: campaignExportJobs.id });
    return failed.length > 0 ? "failed" : "skipped";
  }
  const [sendable] = await database
    .update(campaignExportJobs)
    .set({
      dispatchAttempts: sql`${campaignExportJobs.dispatchAttempts} + 1`,
      lastDispatchError: null,
      updatedAt: now,
    })
    .where(
      and(
        eq(campaignExportJobs.id, jobId),
        eq(campaignExportJobs.status, "queued"),
        isNull(campaignExportJobs.queueEnqueuedAt),
        eq(campaignExportJobs.payload, job.payload ?? ""),
      ),
    )
    .returning({ id: campaignExportJobs.id });
  if (!sendable) return "skipped";
  try {
    await enqueueCampaignExportMessage(queue, message);
    await database
      .update(campaignExportJobs)
      .set({
        queueEnqueuedAt: now,
        lastDispatchError: null,
        updatedAt: now,
      })
      .where(eq(campaignExportJobs.id, jobId));
    return "enqueued";
  } catch {
    await database
      .update(campaignExportJobs)
      .set({ lastDispatchError: "queue_send_failed", updatedAt: now })
      .where(eq(campaignExportJobs.id, jobId));
    return "pending_recovery";
  }
}

export async function recoverPendingCampaignExportDispatches(
  env: CampaignExportQueueEnv & Env,
  options: { now?: Date; database?: DrizzleD1Database<typeof schema> } = {},
) {
  const queue = env.CAMPAIGN_EXPORT_QUEUE;
  if (!queue)
    throw new Error("CAMPAIGN_EXPORT_QUEUE binding is not configured");
  const database = options.database ?? db;
  const now = options.now ?? new Date();
  const staleBefore = new Date(now.getTime() - 30_000);
  const expired = await database
    .select({ id: campaignExportJobs.id })
    .from(campaignExportJobs)
    .where(
      and(
        eq(campaignExportJobs.status, "processing"),
        or(
          lte(campaignExportJobs.leaseExpiresAt, now),
          and(
            isNull(campaignExportJobs.leaseExpiresAt),
            lt(
              campaignExportJobs.startedAt,
              new Date(now.getTime() - 15 * 60_000),
            ),
          ),
        ),
      ),
    )
    .limit(25);
  for (const job of expired)
    await database
      .update(campaignExportJobs)
      .set({
        status: "queued",
        executionToken: null,
        leaseExpiresAt: null,
        queueEnqueuedAt: null,
        availableAt: now,
        updatedAt: now,
      })
      .where(
        and(
          eq(campaignExportJobs.id, job.id),
          eq(campaignExportJobs.status, "processing"),
          or(
            isNull(campaignExportJobs.leaseExpiresAt),
            lte(campaignExportJobs.leaseExpiresAt, now),
          ),
        ),
      );
  const candidates = await database
    .select({ id: campaignExportJobs.id })
    .from(campaignExportJobs)
    .where(
      and(
        eq(campaignExportJobs.status, "queued"),
        isNull(campaignExportJobs.queueEnqueuedAt),
        or(
          isNull(campaignExportJobs.availableAt),
          lte(campaignExportJobs.availableAt, now),
        ),
        lt(campaignExportJobs.createdAt, staleBefore),
      ),
    )
    .limit(25);
  let enqueued = 0;
  let pending = 0;
  let failed = 0;
  let skipped = 0;
  for (const candidate of candidates) {
    const result = await dispatchCampaignExportJob(
      database,
      queue,
      candidate.id,
      now,
    );
    if (result === "enqueued") enqueued += 1;
    else if (result === "pending_recovery") pending += 1;
    else if (result === "failed") failed += 1;
    else skipped += 1;
  }
  return { scanned: candidates.length, enqueued, pending, failed, skipped };
}
