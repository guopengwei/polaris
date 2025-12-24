import { createAlertDispatcher } from "@workers/shared/alerts";
import { createWorkerContext } from "@workers/shared/context";
import { getWorkerDb } from "@workers/shared/database";
import { HttpError } from "@workers/shared/errors";
import { jsonResponse } from "@workers/shared/http";
import type { MetricsDispatcher } from "@workers/shared/metrics";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import {
  assertPaymentQueueMessage,
  type PaymentQueueMessage,
} from "@workers/shared/queues";
import { and, eq } from "drizzle-orm";
import {
  integrationDeadLetters,
  paymentBatches,
  paymentBatchItems,
  rewardLedgerEntries,
  user,
} from "~/lib/database/schema";

export type PaymentWorkerEnv = Env & {
  PAYMENT_PROVIDER_BASE_URL?: string;
  PAYMENT_PROVIDER_API_KEY?: string;
};

const PAYMENT_QUEUE_NAME = "polaris-payments";
const MAX_PAYMENT_ATTEMPTS = 5;

class PaymentProviderError extends Error {
  constructor(
    message: string,
    readonly retryable = true,
  ) {
    super(message);
    this.name = "PaymentProviderError";
  }
}

function computeRetryDelay(attempt: number): number {
  const baseDelay = 60;
  const delay = baseDelay * 2 ** Math.max(attempt - 1, 0);
  return Math.min(delay, 30 * 60);
}

function parseBatchMetadata(
  value: string | null | undefined,
): Record<string, unknown> {
  if (!value) {
    return {};
  }
  try {
    const parsed = JSON.parse(value) as unknown;
    if (parsed && typeof parsed === "object") {
      return parsed as Record<string, unknown>;
    }
  } catch (error) {
    console.warn("Failed to parse payment batch metadata", {
      error: error instanceof Error ? error.message : String(error),
    });
  }
  return {};
}

function resolveProviderBaseUrl(env: PaymentWorkerEnv): string {
  const baseUrl = (env as unknown as Record<string, unknown>)
    .PAYMENT_PROVIDER_BASE_URL;
  if (typeof baseUrl !== "string" || baseUrl.length === 0) {
    throw new PaymentProviderError(
      "PAYMENT_PROVIDER_BASE_URL is not set",
      false,
    );
  }
  return baseUrl.replace(/\/+$/u, "");
}

function resolveProviderApiKey(env: PaymentWorkerEnv): string {
  const apiKey = (env as unknown as Record<string, unknown>)
    .PAYMENT_PROVIDER_API_KEY;
  if (typeof apiKey !== "string" || apiKey.length === 0) {
    throw new PaymentProviderError(
      "PAYMENT_PROVIDER_API_KEY is not set",
      false,
    );
  }
  return apiKey;
}

async function fetchPaymentBatch(env: PaymentWorkerEnv, batchId: string) {
  const db = getWorkerDb(env);
  const batch = await db
    .select()
    .from(paymentBatches)
    .where(eq(paymentBatches.id, batchId))
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!batch) {
    return null;
  }

  const items = await db
    .select({
      id: paymentBatchItems.id,
      amountCents: paymentBatchItems.amountCents,
      currency: paymentBatchItems.currency,
      status: paymentBatchItems.status,
      ledgerEntryId: rewardLedgerEntries.id,
      patientId: rewardLedgerEntries.patientId,
      email: user.email,
    })
    .from(paymentBatchItems)
    .innerJoin(
      rewardLedgerEntries,
      eq(paymentBatchItems.ledgerEntryId, rewardLedgerEntries.id),
    )
    .innerJoin(user, eq(rewardLedgerEntries.patientId, user.id))
    .where(and(eq(paymentBatchItems.batchId, batchId)));

  return { batch, items };
}

async function submitPaymentBatch(
  env: PaymentWorkerEnv,
  message: PaymentQueueMessage,
) {
  const baseUrl = resolveProviderBaseUrl(env);
  const apiKey = resolveProviderApiKey(env);
  const endpoint = `${baseUrl}/batches`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      batchId: message.batchId,
      processor: message.processor,
      submittedBy: message.submittedBy,
      metadata: message.metadata ?? {},
    }),
  });

  if (!response.ok) {
    const errorText = await safeReadError(response);
    const retryable = response.status >= 500 || response.status === 429;
    throw new PaymentProviderError(
      `Payment provider request failed (${response.status}): ${errorText}`,
      retryable,
    );
  }

  const data = (await response.json()) as {
    status?: string;
    reference?: string;
  };

  return {
    status: typeof data.status === "string" ? data.status : "submitted",
    reference: typeof data.reference === "string" ? data.reference : null,
  };
}

async function safeReadError(response: Response): Promise<string> {
  try {
    const data = await response.json();
    if (data && typeof data === "object" && "message" in data) {
      const message = (data as { message?: unknown }).message;
      if (typeof message === "string") {
        return message;
      }
    }
    return JSON.stringify(data);
  } catch {
    try {
      return await response.text();
    } catch {
      return "unknown error";
    }
  }
}

async function processPaymentMessage(
  env: PaymentWorkerEnv,
  message: PaymentQueueMessage,
  metrics: MetricsDispatcher,
  logger: ReturnType<typeof createWorkerContext>["logger"],
  attempts: number,
) {
  const db = getWorkerDb(env);
  const batchData = await fetchPaymentBatch(env, message.batchId);
  if (!batchData) {
    logger.warn("Payment batch not found", { batchId: message.batchId });
    return;
  }

  // Idempotency guard: if the batch is already processed/submitted, do not
  // re-submit to the provider when the queue delivers a duplicate message.
  if (batchData.batch.status !== "pending") {
    logger.info("Skipping payment batch; status is not pending", {
      batchId: message.batchId,
      status: batchData.batch.status,
    });
    return;
  }

  const baseMetadata = parseBatchMetadata(batchData.batch.metadata);
  const metadataWithoutLastError: Record<string, unknown> = {
    ...baseMetadata,
  };
  delete metadataWithoutLastError.lastError;
  let providerResult: Awaited<ReturnType<typeof submitPaymentBatch>>;
  try {
    providerResult = await submitPaymentBatch(env, message);
  } catch (error) {
    const failure =
      error instanceof PaymentProviderError
        ? error
        : new PaymentProviderError(String(error));
    const failureTime = new Date();
    const errorMetadata = {
      ...baseMetadata,
      lastError: {
        message: failure.message,
        retryable: failure.retryable,
        attempts,
        occurredAt: failureTime.toISOString(),
      },
    };

    await db
      .update(paymentBatches)
      .set({
        retryAttempts: attempts,
        status: failure.retryable ? "pending" : "failed",
        updatedAt: failureTime,
        metadata: JSON.stringify(errorMetadata),
      })
      .where(eq(paymentBatches.id, message.batchId));

    if (!failure.retryable) {
      await db
        .update(paymentBatchItems)
        .set({
          status: "failed",
          errorCode: "provider_error",
          errorMessage: failure.message,
          updatedAt: failureTime,
        })
        .where(eq(paymentBatchItems.batchId, message.batchId));
    }

    throw failure;
  }

  const now = new Date();
  const providerStatus =
    providerResult.status === "reconciled" ? "reconciled" : "submitted";
  const successMetadata = {
    ...metadataWithoutLastError,
    provider: {
      status: providerResult.status ?? "submitted",
      reference: providerResult.reference ?? null,
      submittedAt: now.toISOString(),
    },
  };

  await db
    .update(paymentBatches)
    .set({
      status: providerStatus,
      submittedAt: now,
      retryAttempts: 0,
      updatedAt: now,
      metadata: JSON.stringify(successMetadata),
    })
    .where(eq(paymentBatches.id, message.batchId));

  await db
    .update(paymentBatchItems)
    .set({
      status: providerStatus === "reconciled" ? "completed" : "processing",
      updatedAt: now,
      metadata: providerResult.reference
        ? JSON.stringify({ providerReference: providerResult.reference })
        : null,
    })
    .where(eq(paymentBatchItems.batchId, message.batchId));

  metrics.record("payments.batch_processed", {
    dims: {
      processor: message.processor,
      status: providerResult.status ?? "submitted",
    },
    values: {
      itemCount: batchData.items.length,
    },
  });
}

async function handleQueue(
  batch: MessageBatch<PaymentQueueMessage>,
  env: PaymentWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "payment-worker",
    new Request("https://queue.internal"),
    env,
    execution,
  );
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "payments",
    logger: context.logger,
  });
  const alerts = createAlertDispatcher(env, context.logger, "payment-worker");

  for (const message of batch.messages) {
    const payload = assertPaymentQueueMessage(message.body);
    const logger = context.logger.child({
      batchId: payload.batchId,
      processor: payload.processor,
    });
    const start = context.now();
    try {
      await processPaymentMessage(
        env,
        payload,
        metrics,
        logger,
        message.attempts,
      );
      metrics.queueJob({
        queue: "PAYMENT_QUEUE",
        jobType: "payment_batch",
        status: "succeeded",
        durationMs: context.now() - start,
        attempts: message.attempts,
        traceId: context.traceId,
        requestId: context.requestId,
      });
      message.ack();
    } catch (error) {
      const failure =
        error instanceof PaymentProviderError
          ? error
          : new PaymentProviderError(String(error));

      metrics.queueJob({
        queue: "PAYMENT_QUEUE",
        jobType: "payment_batch",
        status: "failed",
        durationMs: context.now() - start,
        attempts: message.attempts,
        error: failure.message,
        traceId: context.traceId,
        requestId: context.requestId,
      });

      logger.error("Payment batch processing failed", {
        error: failure.message,
        retryable: failure.retryable,
        attempts: message.attempts,
      });

      if (failure.retryable && message.attempts < MAX_PAYMENT_ATTEMPTS) {
        const delaySeconds = computeRetryDelay(message.attempts + 1);
        message.retry({ delaySeconds });
        logger.warn("Retrying payment batch", {
          delaySeconds,
        });
        continue;
      }

      message.ack();
      await recordPaymentDeadLetter(env, payload, failure, message.attempts);
      await alerts.notify({
        worker: "payment-worker",
        severity: "critical",
        kind: "payments.dead_letter",
        message: `Payment batch ${payload.batchId} moved to dead letter`,
        context: {
          processor: payload.processor,
          retryable: failure.retryable,
          attempts: message.attempts,
        },
      });
    }
  }
}

async function handleFetch(
  request: Request,
  env: PaymentWorkerEnv,
  execution: ExecutionContext,
) {
  const context = createWorkerContext(
    "payment-worker",
    request,
    env,
    execution,
  );
  const metrics = createMetricsDispatcher({
    dataset: context.bindings.metrics,
    scope: "payments",
    logger: context.logger,
  });
  const composed = async () => {
    const url = new URL(request.url);
    if (url.pathname === "/health") {
      const db = getWorkerDb(env);
      const pendingBatches = await db
        .select({
          count: paymentBatches.id,
        })
        .from(paymentBatches)
        .where(eq(paymentBatches.status, "pending"))
        .then((rows) => rows[0]?.count ?? 0);

      return jsonResponse({
        status: "ok" as const,
        pendingBatches,
        queueBound: Boolean(context.bindings.queues.payment),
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

export default {
  async fetch(
    request: Request,
    env: PaymentWorkerEnv,
    execution: ExecutionContext,
  ) {
    return handleFetch(request, env, execution);
  },
  async queue(
    batch: MessageBatch<PaymentQueueMessage>,
    env: PaymentWorkerEnv,
    execution: ExecutionContext,
  ) {
    await handleQueue(batch, env, execution);
  },
};

async function recordPaymentDeadLetter(
  env: PaymentWorkerEnv,
  payload: PaymentQueueMessage,
  error: Error,
  attempts: number,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  await db.insert(integrationDeadLetters).values({
    id: crypto.randomUUID(),
    queueName: PAYMENT_QUEUE_NAME,
    payload: JSON.stringify({
      batchId: payload.batchId,
      processor: payload.processor,
      submittedBy: payload.submittedBy,
      metadata: payload.metadata ?? null,
    }),
    lastError: error.message,
    attempts,
    status: "pending",
    createdAt: now,
    updatedAt: now,
  });
}
