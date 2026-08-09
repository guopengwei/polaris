import { runCostCheck } from "@workers/analytics/cost-monitor";
import { runDocIngestionCheck } from "@workers/analytics/doc-ingestion-monitor";
import { runQueueReliabilityCheck } from "@workers/analytics/queue-reliability-monitor";
import { runStreamingCheck } from "@workers/analytics/streaming-monitor";
import { createLogger } from "@workers/shared/logger";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createTestContext } from "./utils/test-env";

describe("analytics monitors", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("calculates cost summary and triggers alert when thresholds exceeded", async () => {
    const context = await createTestContext({ seed: false });
    context.env.ANALYTICS_ACCOUNT_ID = "acct_1";
    context.env.ANALYTICS_API_TOKEN = "token";
    context.env.COST_ALERT_THRESHOLD_USD = "1";
    context.env.COST_RATE_GEMINI_PER_1K_TOKENS = "0.002";
    context.env.COST_RATE_WORKER_PER_MILLION_REQUESTS = "0.15";
    context.env.COST_RATE_D1_PER_MILLION_QUERIES = "1.0";
    context.env.COST_RATE_R2_PER_MILLION_OPERATIONS = "0.36";

    const makeResponse = (result: unknown) =>
      new Response(JSON.stringify({ data: result }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        makeResponse([
          {
            request_tokens: 5_000_000,
            response_tokens: 2_000_000,
            total_tokens: 7_000_000,
            call_count: 42,
          },
        ]),
      )
      .mockResolvedValueOnce(
        makeResponse([{ request_count: 600_000, total_duration_ms: 450_000 }]),
      )
      .mockResolvedValueOnce(makeResponse([{ query_count: 350_000 }]))
      .mockResolvedValueOnce(makeResponse([{ operation_count: 450_000 }]));

    const alerts = {
      notify: vi.fn().mockResolvedValue(undefined),
    };
    const metrics = createMetricsDispatcher({
      dataset: context.metrics,
      scope: "analytics",
      logger: createLogger("test"),
    });

    const summary = await runCostCheck(context.env, {
      fetchImpl: fetchMock,
      metrics,
      alerts,
    });

    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(alerts.notify).toHaveBeenCalledTimes(1);
    expect(summary.alertTriggered).toBe(true);
    expect(summary.estimatedTotalUsd).toBeGreaterThan(0);
  });

  it("alerts with critical severity on analytics SQL parser errors", async () => {
    const context = await createTestContext({ seed: false });
    context.env.ANALYTICS_ACCOUNT_ID = "acct_1";
    context.env.ANALYTICS_API_TOKEN = "token";

    const fetchMock = vi.fn(async () => {
      return new Response("line 1:16 mismatched input 'FROMM'", {
        status: 400,
      });
    });

    const alerts = {
      notify: vi.fn().mockResolvedValue(undefined),
    };
    const metrics = createMetricsDispatcher({
      dataset: context.metrics,
      scope: "analytics",
      logger: createLogger("test"),
    });

    await expect(
      runCostCheck(context.env, {
        fetchImpl: fetchMock,
        metrics,
        alerts,
        logger: createLogger("test"),
      }),
    ).rejects.toThrow(/analytics query failed/i);

    expect(alerts.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        worker: "analytics-cost",
        kind: "analytics.query_syntax_error",
        severity: "critical",
      }),
    );
  });

  it("normalizes null aggregate rows from cost queries", async () => {
    const context = await createTestContext({ seed: false });
    context.env.ANALYTICS_ACCOUNT_ID = "acct_1";
    context.env.ANALYTICS_API_TOKEN = "token";

    const makeResponse = (result: unknown) =>
      new Response(JSON.stringify({ data: result }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        makeResponse([
          {
            request_tokens: null,
            response_tokens: null,
            total_tokens: null,
            call_count: null,
          },
        ]),
      )
      .mockResolvedValueOnce(
        makeResponse([
          {
            request_count: null,
            total_duration_ms: null,
          },
        ]),
      )
      .mockResolvedValueOnce(makeResponse([{ query_count: null }]))
      .mockResolvedValueOnce(makeResponse([{ operation_count: null }]));

    const summary = await runCostCheck(context.env, {
      fetchImpl: fetchMock,
    });

    expect(summary.usage).toEqual({
      gemini: {
        request_tokens: 0,
        response_tokens: 0,
        total_tokens: 0,
        call_count: 0,
      },
      workers: {
        request_count: 0,
        total_duration_ms: 0,
      },
      d1: {
        query_count: 0,
      },
      r2: {
        operation_count: 0,
      },
    });
    expect(summary.estimatedTotalUsd).toBe(0);
    expect(summary.alertTriggered).toBe(false);
  });

  it("normalizes string aggregate rows from cost queries", async () => {
    const context = await createTestContext({ seed: false });
    context.env.ANALYTICS_ACCOUNT_ID = "acct_1";
    context.env.ANALYTICS_API_TOKEN = "token";
    context.env.COST_ALERT_THRESHOLD_USD = "1";
    context.env.COST_RATE_GEMINI_PER_1K_TOKENS = "0.002";
    context.env.COST_RATE_WORKER_PER_MILLION_REQUESTS = "0.15";
    context.env.COST_RATE_D1_PER_MILLION_QUERIES = "1.0";
    context.env.COST_RATE_R2_PER_MILLION_OPERATIONS = "0.36";

    const makeResponse = (result: unknown) =>
      new Response(JSON.stringify({ data: result }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        makeResponse([
          {
            request_tokens: "1000",
            response_tokens: "1000",
            total_tokens: "11000",
            call_count: "2",
          },
        ]),
      )
      .mockResolvedValueOnce(
        makeResponse([
          {
            request_count: "1000000",
            total_duration_ms: "450000",
          },
        ]),
      )
      .mockResolvedValueOnce(makeResponse([{ query_count: "350000" }]))
      .mockResolvedValueOnce(makeResponse([{ operation_count: "450000" }]));

    const summary = await runCostCheck(context.env, {
      fetchImpl: fetchMock,
    });

    expect(summary.usage).toEqual({
      gemini: {
        request_tokens: 1000,
        response_tokens: 1000,
        total_tokens: 11_000,
        call_count: 2,
      },
      workers: {
        request_count: 1_000_000,
        total_duration_ms: 450_000,
      },
      d1: {
        query_count: 350_000,
      },
      r2: {
        operation_count: 450_000,
      },
    });
    expect(summary.estimatedGeminiUsd).toBeCloseTo(0.022, 4);
    expect(summary.estimatedWorkerUsd).toBeCloseTo(0.15, 4);
    expect(summary.estimatedD1Usd).toBeCloseTo(0.35, 4);
    expect(summary.estimatedR2Usd).toBeCloseTo(0.162, 4);
    expect(summary.estimatedTotalUsd).toBeCloseTo(0.684, 4);
    expect(summary.alertTriggered).toBe(false);
  });

  it("flags streaming payload thresholds", async () => {
    const context = await createTestContext({ seed: false });
    context.env.ANALYTICS_ACCOUNT_ID = "acct_1";
    context.env.ANALYTICS_API_TOKEN = "token";
    context.env.STREAMING_ALERT_MAX_BYTES = "1048576";
    context.env.STREAMING_ALERT_MAX_DURATION_MS = "1000";

    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          data: [{ max_bytes: 2_000_000, max_duration_ms: 1_500 }],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const summary = await runStreamingCheck(context.env, {
      fetchImpl: fetchMock,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(summary.alertTriggered).toBe(true);
  });

  it("alerts when document ingestion failure rate exceeds threshold", async () => {
    const context = await createTestContext({ seed: false });
    const env = {
      ...context.env,
      ANALYTICS_ACCOUNT_ID: "acct_1",
      ANALYTICS_API_TOKEN: "token",
      DOC_FAILURE_ALERT_THRESHOLD: "0.05",
    } as unknown as typeof context.env;

    const fetchMock = vi.fn(async (_input: RequestInfo, init?: RequestInit) => {
      const sql = String(init?.body ?? "");
      expect(sql).toContain("lower(blob6) = 'failed'");
      expect(sql).toContain("lower(blob6) = 'manual_review'");
      expect(sql).toContain("endsWith(index1, ':doc.gemini_extraction')");
      expect(sql).not.toContain("blob4");
      expect(sql).not.toContain("position(");

      return new Response(
        JSON.stringify({
          data: [
            {
              total_count: 100,
              failure_count: 4,
              manual_review_count: 3,
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const alerts = { notify: vi.fn().mockResolvedValue(undefined) };
    const metrics = createMetricsDispatcher({
      dataset: context.metrics,
      scope: "analytics",
      logger: createLogger("test"),
    });

    const summary = await runDocIngestionCheck(env, {
      fetchImpl: fetchMock,
      alerts,
      metrics,
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(summary.alertTriggered).toBe(true);
    expect(alerts.notify).toHaveBeenCalledTimes(1);
    expect(summary.failureRate).toBeCloseTo(0.07);
  });

  it("normalizes string aggregates for the doc ingestion monitor", async () => {
    const context = await createTestContext({ seed: false });
    const env = {
      ...context.env,
      ANALYTICS_ACCOUNT_ID: "acct_1",
      ANALYTICS_API_TOKEN: "token",
      DOC_FAILURE_ALERT_THRESHOLD: "0.05",
    } as unknown as typeof context.env;

    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          data: [
            {
              total_count: "100",
              failure_count: "4",
              manual_review_count: "3",
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const summary = await runDocIngestionCheck(env, {
      fetchImpl: fetchMock,
    });

    expect(summary.totalCount).toBe(100);
    expect(summary.failureCount).toBe(4);
    expect(summary.manualReviewCount).toBe(3);
    expect(summary.failureRate).toBeCloseTo(0.07);
    expect(summary.alertTriggered).toBe(true);
  });

  it("alerts on non-syntax query failures for doc ingestion monitor", async () => {
    const context = await createTestContext({ seed: false });
    const env = {
      ...context.env,
      ANALYTICS_ACCOUNT_ID: "acct_1",
      ANALYTICS_API_TOKEN: "token",
      DOC_FAILURE_ALERT_THRESHOLD: "0.2",
    } as unknown as typeof context.env;

    const fetchMock = vi.fn(async () => {
      return new Response("upstream timeout", {
        status: 502,
      });
    });

    const alerts = { notify: vi.fn().mockResolvedValue(undefined) };
    const metrics = createMetricsDispatcher({
      dataset: context.metrics,
      scope: "analytics",
      logger: createLogger("test"),
    });

    await expect(
      runDocIngestionCheck(env, {
        fetchImpl: fetchMock,
        alerts,
        metrics,
        logger: createLogger("test"),
      }),
    ).rejects.toThrow(/analytics query failed/i);

    expect(alerts.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        worker: "analytics-doc-ingestion",
        kind: "analytics.query_failed",
        severity: "warning",
      }),
    );
  });

  it("does not alert when failure rate stays below configured threshold", async () => {
    const context = await createTestContext({ seed: false });
    const env = {
      ...context.env,
      ANALYTICS_ACCOUNT_ID: "acct_1",
      ANALYTICS_API_TOKEN: "token",
      DOC_FAILURE_ALERT_THRESHOLD: "0.2",
    } as unknown as typeof context.env;

    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          data: [
            {
              total_count: 50,
              failure_count: 2,
              manual_review_count: 1,
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const alerts = { notify: vi.fn().mockResolvedValue(undefined) };
    const metrics = createMetricsDispatcher({
      dataset: context.metrics,
      scope: "analytics",
      logger: createLogger("test"),
    });

    const summary = await runDocIngestionCheck(env, {
      fetchImpl: fetchMock,
      alerts,
      metrics,
    });

    expect(summary.alertTriggered).toBe(false);
    expect(alerts.notify).not.toHaveBeenCalled();
  });

  it("alerts when queue reliability breaches failure and retry thresholds", async () => {
    const context = await createTestContext({ seed: false });
    const env = {
      ...context.env,
      ANALYTICS_ACCOUNT_ID: "acct_1",
      ANALYTICS_API_TOKEN: "token",
      QUEUE_FAILURE_ALERT_THRESHOLD: "0.1",
      QUEUE_FAILURE_ALERT_WINDOW_HOURS: "6",
      QUEUE_FAILURE_MIN_EVENTS: "20",
      QUEUE_RETRY_ATTEMPT_ALERT_THRESHOLD: "4",
    } as unknown as typeof context.env;

    const fetchMock = vi.fn(async (_input: RequestInfo, init?: RequestInit) => {
      const sql = String(init?.body ?? "");
      expect(sql).toContain("endsWith(index1, ':queue.job')");
      expect(sql).toContain("GROUP BY blob7, blob8");

      return new Response(
        JSON.stringify({
          data: [
            {
              queue_name: "AI_QUEUE",
              job_type: "molecular-tumor-board",
              total_count: 120,
              failure_count: 30,
              success_count: 90,
              total_attempts: 220,
              max_attempts: 6,
            },
            {
              queue_name: "DOCUMENT_QUEUE",
              job_type: "document_ingestion",
              total_count: 80,
              failure_count: 4,
              success_count: 76,
              total_attempts: 95,
              max_attempts: 2,
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const alerts = { notify: vi.fn().mockResolvedValue(undefined) };
    const metrics = createMetricsDispatcher({
      dataset: context.metrics,
      scope: "analytics",
      logger: createLogger("test"),
    });

    const summary = await runQueueReliabilityCheck(env, {
      fetchImpl: fetchMock,
      alerts,
      metrics,
    });

    expect(summary.alertTriggered).toBe(true);
    expect(summary.failureRate).toBeCloseTo(0.17);
    expect(summary.topFailureGroups[0]?.queueName).toBe("AI_QUEUE");
    expect(summary.retryPressureGroups[0]?.jobType).toBe(
      "molecular-tumor-board",
    );
    expect(alerts.notify).toHaveBeenCalledTimes(1);
  });

  it("does not alert when queue reliability stays within configured limits", async () => {
    const context = await createTestContext({ seed: false });
    const env = {
      ...context.env,
      ANALYTICS_ACCOUNT_ID: "acct_1",
      ANALYTICS_API_TOKEN: "token",
      QUEUE_FAILURE_ALERT_THRESHOLD: "0.2",
      QUEUE_FAILURE_ALERT_WINDOW_HOURS: "6",
      QUEUE_FAILURE_MIN_EVENTS: "20",
      QUEUE_RETRY_ATTEMPT_ALERT_THRESHOLD: "4",
    } as unknown as typeof context.env;

    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          data: [
            {
              queue_name: "AI_QUEUE",
              job_type: "guideline-job",
              total_count: 100,
              failure_count: 5,
              success_count: 95,
              total_attempts: 110,
              max_attempts: 2,
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });

    const alerts = { notify: vi.fn().mockResolvedValue(undefined) };
    const metrics = createMetricsDispatcher({
      dataset: context.metrics,
      scope: "analytics",
      logger: createLogger("test"),
    });

    const summary = await runQueueReliabilityCheck(env, {
      fetchImpl: fetchMock,
      alerts,
      metrics,
    });

    expect(summary.alertTriggered).toBe(false);
    expect(summary.retryPressureGroups).toHaveLength(0);
    expect(alerts.notify).not.toHaveBeenCalled();
  });

  it("alerts with critical severity on queue monitor SQL parser errors", async () => {
    const context = await createTestContext({ seed: false });
    const env = {
      ...context.env,
      ANALYTICS_ACCOUNT_ID: "acct_1",
      ANALYTICS_API_TOKEN: "token",
      QUEUE_FAILURE_ALERT_THRESHOLD: "0.2",
      QUEUE_FAILURE_ALERT_WINDOW_HOURS: "6",
    } as unknown as typeof context.env;

    const fetchMock = vi.fn(async () => {
      return new Response("line 1:15 mismatched input 'FORM'", {
        status: 400,
      });
    });

    const alerts = { notify: vi.fn().mockResolvedValue(undefined) };
    const metrics = createMetricsDispatcher({
      dataset: context.metrics,
      scope: "analytics",
      logger: createLogger("test"),
    });

    await expect(
      runQueueReliabilityCheck(env, {
        fetchImpl: fetchMock,
        alerts,
        metrics,
        logger: createLogger("test"),
      }),
    ).rejects.toThrow(/analytics query failed/i);

    expect(alerts.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        worker: "analytics-queue-reliability",
        kind: "analytics.query_syntax_error",
        severity: "critical",
      }),
    );
  });
});
