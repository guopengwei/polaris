import {
  assertCampaignExportMessage,
  type CampaignExportQueueMessage,
  createCampaignExportQueueMessage,
  enqueueCampaignExportMessage,
} from "@workers/shared/queues";
import { and, eq, isNull, lt, lte, or, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { nanoid } from "nanoid";

import { db } from "~/lib/database/db.server";
import type * as schema from "~/lib/database/schema";
import { campaignExportJobs } from "~/lib/database/schema";
import { en } from "~/lib/i18n/locales/en";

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
  metadata?: Record<string, unknown>;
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

  const jobId = nanoid();
  const now = new Date();
  const message = createCampaignExportQueueMessage({
    jobId,
    patientId: options.patientId,
    campaignId: options.campaignId,
    requestedBy: options.requestedBy,
    includeDocuments,
    includeBiomarkers,
    includeTimeline,
    metadata: options.metadata,
  });
  await db.insert(campaignExportJobs).values({
    id: jobId,
    campaignId: options.campaignId,
    patientId: options.patientId,
    status: "queued",
    requestedBy: options.requestedBy,
    priority: options.priority ?? "standard",
    payload: JSON.stringify(message),
    createdAt: now,
    updatedAt: now,
  });

  let dispatchResult: CampaignExportDispatchResult;
  try {
    dispatchResult = await dispatchCampaignExportJob(
      db,
      env.CAMPAIGN_EXPORT_QUEUE,
      jobId,
      now,
    );
  } catch (error) {
    const failure = error instanceof Error ? error : new Error(String(error));
    const failedAt = new Date();

    await db
      .update(campaignExportJobs)
      .set({
        status: "failed",
        errorCode: "QUEUE_ENQUEUE_FAILED",
        errorMessage: failure.message,
        completedAt: failedAt,
      })
      .where(eq(campaignExportJobs.id, jobId));

    throw new CampaignExportScheduleError(messages.startFailed, 503);
  }

  if (dispatchResult === "failed") {
    throw new CampaignExportScheduleError(messages.startFailed, 503);
  }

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
  await database
    .update(campaignExportJobs)
    .set({
      dispatchAttempts: sql`${campaignExportJobs.dispatchAttempts} + 1`,
      lastDispatchError: null,
      updatedAt: now,
    })
    .where(eq(campaignExportJobs.id, jobId));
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
