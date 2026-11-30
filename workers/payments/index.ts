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
import { and, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import {
  integrationDeadLetters,
  paymentBatches,
  paymentBatchItems,
  rewardLedgerEntries,
  user,
} from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";

const diagnostics = createLogger("payments-worker");

export type PaymentWorkerEnv = Env & {
  PAYMENT_PROVIDER_BASE_URL?: string;
  PAYMENT_PROVIDER_API_KEY?: string;
};

const PAYMENT_QUEUE_NAME = "polaris-payments";
const MAX_PAYMENT_ATTEMPTS = 5;
const PAYMENT_SUBMISSION_LEASE_MS = 10 * 60_000;

class PaymentProviderError extends Error {
  constructor(
    message: string,
    readonly retryable = true,
  ) {
    super(message);
    this.name = "PaymentProviderError";
  }
}

class PaymentSubmissionInFlightError extends Error {
  constructor(readonly retryDelaySeconds: number) {
    super("Payment batch submission is already in progress");
    this.name = "PaymentSubmissionInFlightError";
  }
}

function computeRetryDelay(attempt: number): number {
  const baseDelay = 60;
  const delay = baseDelay * 2 ** Math.max(attempt - 1, 0);
  return Math.min(delay, 30 * 60);
}

function computeLeaseRetryDelay(
  leaseExpiresAt: Date,
  now = Date.now(),
): number {
  const remainingMs = leaseExpiresAt.getTime() - now;
  if (remainingMs <= 0) {
    return 5;
  }
  return Math.max(5, Math.min(300, Math.ceil(remainingMs / 1000)));
}

function buildPaymentSubmissionKey(batchId: string): string {
  return `payment-batch:${batchId}`;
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
  } catch {
    diagnostics.warn("Failed to parse payment batch metadata");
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
  idempotencyKey: string,
) {
  const baseUrl = resolveProviderBaseUrl(env);
  const apiKey = resolveProviderApiKey(env);
  const endpoint = `${baseUrl}/batches`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      Authorization: `Bearer ${apiKey}`,
      "Idempotency-Key": idempotencyKey,
    },
    body: JSON.stringify({
      batchId: message.batchId,
      processor: message.processor,
      submittedBy: message.submittedBy,
      metadata: {
        ...(message.metadata ?? {}),
        idempotencyKey,
      },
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
  _deliveryAttempts: number,
) {
  const db = getWorkerDb(env);
  const batchData = await fetchPaymentBatch(env, message.batchId);
  if (!batchData) {
    logger.warn("Payment batch not found", { batchId: message.batchId });
    return;
  }

  let attempts = batchData.batch.retryAttempts;
  if (
    batchData.batch.status === "submitted" ||
    batchData.batch.status === "reconciled"
  ) {
    const metadata = parseBatchMetadata(batchData.batch.metadata);
    const provider = metadata.provider as { reference?: string } | undefined;
    await db
      .update(paymentBatchItems)
      .set({
        status:
          batchData.batch.status === "reconciled" ? "completed" : "processing",
        updatedAt: new Date(),
        metadata: provider?.reference
          ? JSON.stringify({ providerReference: provider.reference })
          : null,
      })
      .where(
        and(
          eq(paymentBatchItems.batchId, message.batchId),
          inArray(paymentBatchItems.status, ["pending", "processing"]),
        ),
      );
    return;
  }
  if (batchData.batch.status === "failed") {
    const error = new Error("payment_batch_failed");
    await recordPaymentDeadLetter(env, message, error, attempts);
    await markPaymentBatchDeadLettered(env, message, error, attempts);
    return;
  }
  if (batchData.batch.status === "canceled") {
    logger.info("Skipping payment batch; status is not pending", {
      batchId: message.batchId,
      status: batchData.batch.status,
    });
    return;
  }

  const now = new Date();
  const baseMetadata = parseBatchMetadata(batchData.batch.metadata);
  const idempotencyKey = buildPaymentSubmissionKey(message.batchId);
  const leaseExpiresAt = new Date(now.getTime() + PAYMENT_SUBMISSION_LEASE_MS);

  if (
    batchData.batch.status === "submitting" &&
    batchData.batch.submissionLeaseExpiresAt &&
    batchData.batch.submissionLeaseExpiresAt.getTime() > now.getTime()
  ) {
    throw new PaymentSubmissionInFlightError(
      computeLeaseRetryDelay(batchData.batch.submissionLeaseExpiresAt),
    );
  }

  const metadataWithoutLastError: Record<string, unknown> = {
    ...baseMetadata,
  };
  delete metadataWithoutLastError.lastError;
  metadataWithoutLastError.submission = {
    idempotencyKey,
    claimedAt: now.toISOString(),
    leaseExpiresAt: leaseExpiresAt.toISOString(),
    traceId: message.traceId ?? null,
    queuedAt: message.queuedAt ?? null,
  };

  const claimedBatch = await db
    .update(paymentBatches)
    .set({
      status: "submitting",
      retryAttempts: sql`${paymentBatches.retryAttempts} + 1`,
      submissionLeaseExpiresAt: leaseExpiresAt,
      updatedAt: now,
      metadata: JSON.stringify(metadataWithoutLastError),
    })
    .where(
      and(
        eq(paymentBatches.id, message.batchId),
        or(
          eq(paymentBatches.status, "pending"),
          and(
            eq(paymentBatches.status, "submitting"),
            or(
              isNull(paymentBatches.submissionLeaseExpiresAt),
              lte(paymentBatches.submissionLeaseExpiresAt, now),
            ),
          ),
        ),
      ),
    )
    .returning({
      id: paymentBatches.id,
      attempts: paymentBatches.retryAttempts,
    });

  if (claimedBatch.length === 0) {
    const refreshedBatch = await db
      .select({
        status: paymentBatches.status,
        submissionLeaseExpiresAt: paymentBatches.submissionLeaseExpiresAt,
      })
      .from(paymentBatches)
      .where(eq(paymentBatches.id, message.batchId))
      .limit(1)
      .then((rows) => rows[0] ?? null);

    if (
      refreshedBatch?.status === "submitting" &&
      refreshedBatch.submissionLeaseExpiresAt &&
      refreshedBatch.submissionLeaseExpiresAt.getTime() > now.getTime()
    ) {
      throw new PaymentSubmissionInFlightError(
        computeLeaseRetryDelay(refreshedBatch.submissionLeaseExpiresAt),
      );
    }

    logger.info("Skipping payment batch after claim race", {
      batchId: message.batchId,
      status: refreshedBatch?.status ?? "missing",
    });
    return;
  }

  attempts = claimedBatch[0]?.attempts ?? attempts + 1;
  let providerResult: Awaited<ReturnType<typeof submitPaymentBatch>>;
  try {
    if (attempts > MAX_PAYMENT_ATTEMPTS)
      throw new PaymentProviderError(
        "Payment submission retry budget exhausted",
        false,
      );
    providerResult = await submitPaymentBatch(env, message, idempotencyKey);
  } catch (error) {
    const failure =
      error instanceof PaymentProviderError
        ? error
        : new PaymentProviderError(String(error));
    const failureTime = new Date();
    const errorMetadata = {
      ...baseMetadata,
      submission: {
        idempotencyKey,
        claimedAt: now.toISOString(),
        failedAt: failureTime.toISOString(),
        traceId: message.traceId ?? null,
      },
      lastError: {
        message: failure.message,
        retryable: failure.retryable,
        attempts,
        occurredAt: failureTime.toISOString(),
      },
    };

    const [failedAttempt] = await db
      .update(paymentBatches)
      .set({
        retryAttempts: attempts,
        status:
          failure.retryable && attempts < MAX_PAYMENT_ATTEMPTS
            ? "pending"
            : "failed",
        submissionLeaseExpiresAt: null,
        updatedAt: failureTime,
        metadata: JSON.stringify(errorMetadata),
      })
      .where(
        and(
          eq(paymentBatches.id, message.batchId),
          eq(paymentBatches.status, "submitting"),
          eq(paymentBatches.retryAttempts, attempts),
          eq(paymentBatches.submissionLeaseExpiresAt, leaseExpiresAt),
        ),
      )
      .returning({ id: paymentBatches.id });
    if (!failedAttempt) throw new PaymentSubmissionInFlightError(30);

    if (!failure.retryable || attempts >= MAX_PAYMENT_ATTEMPTS) {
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

    throw new PaymentProviderError(
      failure.message,
      failure.retryable && attempts < MAX_PAYMENT_ATTEMPTS,
    );
  }

  const completedAt = new Date();
  const providerStatus =
    providerResult.status === "reconciled" ? "reconciled" : "submitted";
  const successMetadata = {
    ...metadataWithoutLastError,
    provider: {
      status: providerResult.status ?? "submitted",
      reference: providerResult.reference ?? null,
      submittedAt: completedAt.toISOString(),
    },
    submission: {
      idempotencyKey,
      claimedAt: now.toISOString(),
      completedAt: completedAt.toISOString(),
      traceId: message.traceId ?? null,
    },
  };

  const [settled] = await db
    .update(paymentBatches)
    .set({
      status: providerStatus,
      submittedAt: completedAt,
      retryAttempts: 0,
      submissionLeaseExpiresAt: null,
      updatedAt: completedAt,
      metadata: JSON.stringify(successMetadata),
    })
    .where(
      and(
        eq(paymentBatches.id, message.batchId),
        eq(paymentBatches.status, "submitting"),
        eq(paymentBatches.retryAttempts, attempts),
        eq(paymentBatches.submissionLeaseExpiresAt, leaseExpiresAt),
      ),
    )
    .returning({ id: paymentBatches.id });
  if (!settled) throw new PaymentSubmissionInFlightError(30);

  await db
    .update(paymentBatchItems)
    .set({
      status: providerStatus === "reconciled" ? "completed" : "processing",
      updatedAt: completedAt,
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
      if (error instanceof PaymentSubmissionInFlightError) {
        metrics.queueJob({
          queue: "PAYMENT_QUEUE",
          jobType: "payment_batch",
          status: "failed",
          durationMs: context.now() - start,
          attempts: message.attempts,
          error: error.message,
          traceId: context.traceId,
          requestId: context.requestId,
        });

        logger.warn("Payment batch submission already leased", {
          attempts: message.attempts,
          retryDelaySeconds: error.retryDelaySeconds,
        });

        message.retry({ delaySeconds: error.retryDelaySeconds });
        continue;
      }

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

      const durable = await getWorkerDb(env).query.paymentBatches.findFirst({
        where: eq(paymentBatches.id, payload.batchId),
      });
      const attempts = durable?.retryAttempts ?? 0;
      if (failure.retryable && durable?.status !== "failed") {
        const delaySeconds = computeRetryDelay(message.attempts + 1);
        message.retry({ delaySeconds });
        logger.warn("Retrying payment batch", {
          delaySeconds,
        });
        continue;
      }

      await recordPaymentDeadLetter(env, payload, failure, attempts);
      await markPaymentBatchDeadLettered(env, payload, failure, attempts);
      message.ack();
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

async function markPaymentBatchDeadLettered(
  env: PaymentWorkerEnv,
  payload: PaymentQueueMessage,
  error: Error,
  attempts: number,
) {
  const db = getWorkerDb(env);
  const now = new Date();
  const baseMetadata = await db
    .select({ metadata: paymentBatches.metadata })
    .from(paymentBatches)
    .where(eq(paymentBatches.id, payload.batchId))
    .limit(1)
    .then((rows) => parseBatchMetadata(rows[0]?.metadata));

  const [settled] = await db
    .update(paymentBatches)
    .set({
      status: "failed",
      retryAttempts: attempts,
      submissionLeaseExpiresAt: null,
      updatedAt: now,
      metadata: JSON.stringify({
        ...baseMetadata,
        deadLetter: {
          queueName: PAYMENT_QUEUE_NAME,
          attempts,
          occurredAt: now.toISOString(),
          error: error.message,
        },
      }),
    })
    .where(
      and(
        eq(paymentBatches.id, payload.batchId),
        eq(paymentBatches.status, "failed"),
        eq(paymentBatches.retryAttempts, attempts),
      ),
    )
    .returning({ id: paymentBatches.id });
  if (!settled) return;

  await db
    .update(paymentBatchItems)
    .set({
      status: "failed",
      errorCode: "dead_lettered",
      errorMessage: error.message,
      updatedAt: now,
    })
    .where(eq(paymentBatchItems.batchId, payload.batchId));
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
      return jsonResponse({ status: "ok" as const });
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
  await db
    .insert(integrationDeadLetters)
    .values({
      id: `payment:${payload.batchId}`,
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
    })
    .onConflictDoNothing();
}
