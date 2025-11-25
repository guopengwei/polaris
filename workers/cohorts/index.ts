import { createAlertDispatcher } from "@workers/shared/alerts";
import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import { jsonResponse } from "@workers/shared/http";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { sql } from "drizzle-orm";

import { campaignMatches, integrationDeadLetters } from "~/lib/database/schema";
import { refreshCampaignMatches } from "~/lib/services/cohort-matcher.server";

type CohortWorkerEnv = Env;
const COHORT_WORKER_QUEUE_NAME = "polaris-cohort-matcher";

export default {
  async fetch(
    request: Request,
    env: CohortWorkerEnv,
    execution: ExecutionContext,
  ) {
    return handleFetch(request, env, execution);
  },
  async scheduled(
    controller: ScheduledController,
    env: CohortWorkerEnv,
    execution: ExecutionContext,
  ) {
    const context = createWorkerContext(
      "cohort-matcher-worker",
      new Request("https://scheduled.internal"),
      env,
      execution,
    );
    const metrics = createMetricsDispatcher({
      dataset: context.bindings.metrics,
      scope: "cohorts",
      logger: context.logger,
    });
    const alerts = createAlertDispatcher(env, context.logger, "cohort-matcher");
    const db = getWorkerDb(env);

    try {
      const result = await refreshCampaignMatches({
        db,
        logger: context.logger,
        now: new Date(controller.scheduledTime),
      });

      metrics.record("cohort.matches.refresh", {
        dims: {
          worker: "cohort-matcher",
        },
        values: {
          campaigns: result.campaignsProcessed,
          matches: result.matchesComputed,
          inserted: result.inserted,
          removed: result.removed,
        },
      });
    } catch (error) {
      const failure = error instanceof Error ? error : new Error(String(error));
      context.logger.error("Cohort matcher run failed", {
        error: failure.message,
      });
      await recordCohortDeadLetter(env, controller.scheduledTime, failure);
      await alerts.notify({
        worker: "cohort-matcher",
        severity: "critical",
        kind: "cohort.run_failed",
        message: "Cohort matcher scheduled run failed",
        context: {
          scheduledTime: controller.scheduledTime,
        },
      });
      throw failure;
    }
  },
};

async function handleFetch(
  request: Request,
  env: CohortWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "cohort-matcher-worker",
    request,
    env,
    execution,
  );
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "cohorts",
    logger: context.logger,
  });

  const route = async () => {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      const db = getWorkerDb(env);
      const [row] = (await db
        .select({
          count: sql<number>`COUNT(1)`,
        })
        .from(campaignMatches)) satisfies { count: number }[];
      const matches = row?.count ?? 0;
      return jsonResponse({
        status: "ok" as const,
        matches,
      });
    }
    throw new HttpError(404, "Not Found");
  };

  const start = context.now();
  try {
    const response = await route();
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

async function recordCohortDeadLetter(
  env: CohortWorkerEnv,
  scheduledTime: number,
  error: Error,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  await db.insert(integrationDeadLetters).values({
    id: crypto.randomUUID(),
    queueName: COHORT_WORKER_QUEUE_NAME,
    payload: JSON.stringify({ scheduledTime }),
    lastError: error.message,
    attempts: 1,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });
}
