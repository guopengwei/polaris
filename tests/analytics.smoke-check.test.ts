import {
  renderSmokeSql,
  runAnalyticsSmokeCheck,
} from "@workers/analytics/smoke-check";
import { createMetricsDispatcher } from "@workers/shared/metrics";
import { describe, expect, it, vi } from "vitest";
import { createLogger } from "~/lib/observability/logger";

function createMetricCapture() {
  const points: AnalyticsEngineDataPoint[] = [];
  const dataset: AnalyticsEngineDataset = {
    writeDataPoint(point?: AnalyticsEngineDataPoint) {
      if (point) {
        points.push(point);
      }
    },
  };

  return { dataset, points };
}

describe("analytics smoke check", () => {
  it("skips by default in production", async () => {
    const fetchMock = vi.fn();

    const summary = await runAnalyticsSmokeCheck(
      {
        ENVIRONMENT: "production",
        ANALYTICS_ACCOUNT_ID: "acct_1",
        ANALYTICS_API_TOKEN: "token",
      } as unknown as Env,
      {
        fetchImpl: fetchMock,
      },
    );

    expect(summary.skipped).toBe(true);
    expect(summary.reason).toBe("production");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("allows explicit disable outside production", async () => {
    const fetchMock = vi.fn();

    const summary = await runAnalyticsSmokeCheck(
      {
        ENVIRONMENT: "staging",
        ANALYTICS_SMOKE_ENABLED: "false",
        ANALYTICS_ACCOUNT_ID: "acct_1",
        ANALYTICS_API_TOKEN: "token",
      } as unknown as Env,
      {
        fetchImpl: fetchMock,
      },
    );

    expect(summary.skipped).toBe(true);
    expect(summary.reason).toBe("disabled");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("skips when credentials are unavailable", async () => {
    const fetchMock = vi.fn();

    const summary = await runAnalyticsSmokeCheck(
      {
        ENVIRONMENT: "staging",
      } as unknown as Env,
      {
        fetchImpl: fetchMock,
      },
    );

    expect(summary.skipped).toBe(true);
    expect(summary.reason).toBe("missing_credentials");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("writes synthetic metric and verifies query in non-production", async () => {
    const { dataset, points } = createMetricCapture();
    const metrics = createMetricsDispatcher({
      dataset,
      scope: "analytics",
      logger: createLogger("test"),
    });

    const fetchMock = vi.fn(async (_input: RequestInfo, init?: RequestInit) => {
      expect(String(init?.body ?? "")).toContain(
        "endsWith(index1, ':analytics.synthetic_smoke')",
      );
      return new Response(
        JSON.stringify({
          data: [{ event_count: 3, latest_seen_at: "2026-02-11T00:00:00Z" }],
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      );
    });

    const alerts = {
      notify: vi.fn().mockResolvedValue(undefined),
    };

    const summary = await runAnalyticsSmokeCheck(
      {
        ENVIRONMENT: "staging",
        ANALYTICS_ACCOUNT_ID: "acct_1",
        ANALYTICS_API_TOKEN: "token",
      } as unknown as Env,
      {
        fetchImpl: fetchMock,
        metrics,
        alerts,
        logger: createLogger("test"),
        worker: "analytics-cost",
        runId: "probe-run-id",
      },
    );

    expect(summary.skipped).toBe(false);
    expect(summary.eventCount).toBe(3);
    expect(summary.latestSeenAt).toBe("2026-02-11T00:00:00Z");
    expect(summary.alertTriggered).toBe(false);
    expect(alerts.notify).not.toHaveBeenCalled();

    expect(points).toHaveLength(1);
    expect(points[0]?.indexes).toEqual(["analytics:analytics.synthetic_smoke"]);
    expect(points[0]?.doubles).toEqual([1]);
    expect(points[0]?.blobs?.[5]).toBe("probe");
    expect(points[0]?.blobs?.[6]).toBe("analytics-cost");
    expect(points[0]?.blobs?.[7]).toBe("staging");
  });

  it("alerts when empty smoke result is configured as actionable", async () => {
    const { dataset } = createMetricCapture();
    const metrics = createMetricsDispatcher({
      dataset,
      scope: "analytics",
      logger: createLogger("test"),
    });

    const alerts = {
      notify: vi.fn().mockResolvedValue(undefined),
    };

    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          data: [{ event_count: 0, latest_seen_at: null }],
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      );
    });

    const summary = await runAnalyticsSmokeCheck(
      {
        ENVIRONMENT: "staging",
        ANALYTICS_ACCOUNT_ID: "acct_1",
        ANALYTICS_API_TOKEN: "token",
        ANALYTICS_SMOKE_ALERT_ON_EMPTY: "true",
      } as unknown as Env,
      {
        fetchImpl: fetchMock,
        metrics,
        alerts,
        logger: createLogger("test"),
      },
    );

    expect(summary.skipped).toBe(false);
    expect(summary.alertTriggered).toBe(true);
    expect(alerts.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        worker: "analytics-smoke",
        kind: "analytics.smoke.no_data",
        severity: "warning",
      }),
    );
  });

  it("alerts when smoke query fails with SQL parser errors", async () => {
    const { dataset } = createMetricCapture();
    const metrics = createMetricsDispatcher({
      dataset,
      scope: "analytics",
      logger: createLogger("test"),
    });

    const fetchMock = vi.fn(async () => {
      return new Response("line 1:22 mismatched input 'SELEC'", {
        status: 400,
      });
    });

    const alerts = {
      notify: vi.fn().mockResolvedValue(undefined),
    };

    const summary = await runAnalyticsSmokeCheck(
      {
        ENVIRONMENT: "development",
        ANALYTICS_ACCOUNT_ID: "acct_1",
        ANALYTICS_API_TOKEN: "token",
      } as unknown as Env,
      {
        fetchImpl: fetchMock,
        metrics,
        alerts,
        logger: createLogger("test"),
      },
    );

    expect(summary.alertTriggered).toBe(true);
    expect(summary.error).toMatch(/Analytics query failed/);
    expect(alerts.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        worker: "analytics-smoke",
        kind: "analytics.query_syntax_error",
        severity: "critical",
      }),
    );
  });

  it("renders smoke SQL with provided window", () => {
    expect(renderSmokeSql(12)).toContain("INTERVAL '12' HOUR");
  });
});
