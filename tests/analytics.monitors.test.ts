import { runCostCheck } from "@workers/analytics/cost-monitor";
import { runDocIngestionCheck } from "@workers/analytics/doc-ingestion-monitor";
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
      new Response(JSON.stringify({ result }), {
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

  it("flags streaming payload thresholds", async () => {
    const context = await createTestContext({ seed: false });
    context.env.ANALYTICS_ACCOUNT_ID = "acct_1";
    context.env.ANALYTICS_API_TOKEN = "token";
    context.env.STREAMING_ALERT_MAX_BYTES = "1048576";
    context.env.STREAMING_ALERT_MAX_DURATION_MS = "1000";

    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          result: [{ max_bytes: 2_000_000, max_duration_ms: 1_500 }],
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

    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          result: [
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
          result: [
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
});
