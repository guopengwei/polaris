import {
  createCampaignExportQueueMessage,
  enqueueCampaignExportMessage,
} from "@workers/shared/queues";
import { eq } from "drizzle-orm";
import { nanoid } from "nanoid";

import { db } from "~/lib/database/db.server";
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
  await db.insert(campaignExportJobs).values({
    id: jobId,
    campaignId: options.campaignId,
    patientId: options.patientId,
    status: "queued",
    requestedBy: options.requestedBy,
    priority: options.priority ?? "standard",
    createdAt: now,
  });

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

  try {
    await enqueueCampaignExportMessage(env.CAMPAIGN_EXPORT_QUEUE, message);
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

  return { jobId };
}
