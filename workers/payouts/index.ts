import { createAlertDispatcher } from "@workers/shared/alerts";
import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import { jsonResponse } from "@workers/shared/http";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { and, eq, isNull, sql } from "drizzle-orm";

import {
  integrationDeadLetters,
  paymentBatchItems,
  rewardLedgerEntries,
} from "~/lib/database/schema";
import { createPaymentBatchForCampaign } from "~/lib/services/payment-batches.server";

export type PayoutWorkerEnv = Env & {
  PAYMENT_QUEUE?: Queue;
  PAYMENT_AUTOMATION_USER_ID?: string;
  PAYMENT_AUTOMATION_PROCESSOR?: string;
};

const MAX_CAMPAIGNS_PER_RUN = 5;
const PAYOUT_AUTOMATION_QUEUE_NAME = "polaris-payouts";

export default {
  async fetch(
    request: Request,
    env: PayoutWorkerEnv,
    execution: ExecutionContext,
  ) {
    return handleFetch(request, env, execution);
  },
  async scheduled(
    controller: ScheduledController,
    env: PayoutWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext(
      "payout-worker",
      new Request("https://scheduled.internal"),
      env,
      execution,
    );
    const metrics = createMetricsDispatcher({
      dataset: context.bindings.metrics,
      scope: "payments",
      logger: context.logger,
    });
    const alerts = createAlertDispatcher(env, context.logger, "payout-worker");

    try {
      await processPendingCampaigns(context, metrics, alerts);
    } catch (error) {
      context.logger.error("Payout worker run failed", {
        error: error instanceof Error ? error.message : String(error),
      });
      await alerts.notify({
        worker: "payout-worker",
        severity: "critical",
        kind: "payouts.run_failed",
        message: "Payout worker run failed",
        context: {
          scheduledTime: controller.scheduledTime,
        },
      });
      throw error;
    }
  },
};

async function processPendingCampaigns(
  context: ReturnType<typeof createWorkerContext<PayoutWorkerEnv>>,
  metrics: ReturnType<typeof createMetricsDispatcher>,
  alerts: ReturnType<typeof createAlertDispatcher>,
) {
  const db = getWorkerDb(context.env);
  const pendingCampaigns = await db
    .select({
      campaignId: rewardLedgerEntries.campaignId,
      pendingCount: sql<number>`COUNT(1)`,
    })
    .from(rewardLedgerEntries)
    .leftJoin(
      paymentBatchItems,
      eq(paymentBatchItems.ledgerEntryId, rewardLedgerEntries.id),
    )
    .where(
      and(
        eq(rewardLedgerEntries.status, "pending"),
        isNull(paymentBatchItems.id),
      ),
    )
    .groupBy(rewardLedgerEntries.campaignId)
    .limit(MAX_CAMPAIGNS_PER_RUN)
    .then((rows) =>
      rows.map((row) => ({
        campaignId: row.campaignId,
        pendingCount: Number(row.pendingCount ?? 0),
      })),
    );

  if (pendingCampaigns.length === 0) {
    context.logger.info("No pending reward ledger entries detected");
    return;
  }

  const submittedBy =
    context.env.PAYMENT_AUTOMATION_USER_ID ?? "admin_user_default";
  const processor = context.env.PAYMENT_AUTOMATION_PROCESSOR ?? "tango";
  let failureCount = 0;

  for (const campaign of pendingCampaigns) {
    try {
      const result = await createPaymentBatchForCampaign({
        campaignId: campaign.campaignId,
        processor,
        submittedBy,
        db,
        queue: context.env.PAYMENT_QUEUE,
        metadata: { automation: true },
      });

      if (result.status === "noop") {
        continue;
      }

      metrics.record("payments.batch_created", {
        dims: {
          processor,
          campaignId: campaign.campaignId,
          source: "automation",
        },
        values: { itemCount: result.itemCount },
      });

      if (result.queued) {
        metrics.queueJob({
          queue: "PAYMENT_QUEUE",
          jobType: "payment_batch",
          status: "queued",
          durationMs: 0,
          attempts: 0,
        });
      } else {
        context.logger.warn("PAYMENT_QUEUE binding missing; batch not queued", {
          batchId: result.batchId,
          campaignId: campaign.campaignId,
        });
      }

      context.logger.info("Automated payment batch created", {
        campaignId: campaign.campaignId,
        batchId: result.batchId,
        itemCount: result.itemCount,
      });
    } catch (error) {
      failureCount += 1;
      const failure = error instanceof Error ? error : new Error(String(error));
      context.logger.error("Failed to create payment batch for campaign", {
        campaignId: campaign.campaignId,
        pendingCount: campaign.pendingCount,
        error: failure.message,
      });
      await recordPayoutDeadLetter(
        context.env,
        {
          campaignId: campaign.campaignId,
          pendingCount: campaign.pendingCount,
          processor,
          submittedBy,
        },
        failure,
      );
      await alerts.notify({
        worker: "payout-worker",
        severity: "critical",
        kind: "payouts.dead_letter",
        message: `Automated payout batch failed for campaign ${campaign.campaignId}`,
        context: {
          campaignId: campaign.campaignId,
          pendingCount: campaign.pendingCount,
          error: failure.message,
        },
      });
    }
  }

  if (failureCount > 0) {
    throw new Error(
      `Failed to create payout batches for ${failureCount} campaign(s)`,
    );
  }
}

async function handleFetch(
  request: Request,
  env: PayoutWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext("payout-worker", request, env, execution);
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "payments",
    logger: context.logger,
  });

  const composed = async () => {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      const db = getWorkerDb(env);
      const pending = await db
        .select({ count: sql<number>`COUNT(1)` })
        .from(rewardLedgerEntries)
        .leftJoin(
          paymentBatchItems,
          eq(paymentBatchItems.ledgerEntryId, rewardLedgerEntries.id),
        )
        .where(
          and(
            eq(rewardLedgerEntries.status, "pending"),
            isNull(paymentBatchItems.id),
          ),
        )
        .then((rows) => Number(rows.at(0)?.count ?? 0));

      return jsonResponse({
        status: "ok" as const,
        pending,
      });
    }

    throw new HttpError(404, "Not Found");
  };

  const start = context.now();
  try {
    const response = await composed();
    metrics.httpRequest({
      method: request.method,
      path: new URL(request.url).pathname,
      status: response.status,
      durationMs: context.now() - start,
    });
    return response;
  } catch (error) {
    const failure =
      error instanceof HttpError ? error : new HttpError(500, "Internal Error");
    metrics.httpRequest({
      method: request.method,
      path: new URL(request.url).pathname,
      status: failure.status,
      durationMs: context.now() - start,
      error: failure.message,
    });
    return jsonResponse(
      { status: "error", message: failure.message },
      { status: failure.status },
    );
  }
}

async function recordPayoutDeadLetter(
  env: PayoutWorkerEnv,
  payload: Record<string, unknown>,
  error: Error,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  await db.insert(integrationDeadLetters).values({
    id: crypto.randomUUID(),
    queueName: PAYOUT_AUTOMATION_QUEUE_NAME,
    payload: JSON.stringify(payload),
    lastError: error.message,
    attempts: 1,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });
}
