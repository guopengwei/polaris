import { runSmokeMonitor } from "@workers/analytics/smoke-monitor";
import { describe, expect, it, vi } from "vitest";

describe("analytics smoke monitor worker", () => {
  it("returns skipped summary in production", async () => {
    const fetchMock = vi.fn();

    const summary = await runSmokeMonitor(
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

  it("queries analytics in non-production", async () => {
    const fetchMock = vi.fn(async () => {
      return new Response(
        JSON.stringify({
          data: [{ event_count: 1, latest_seen_at: "2026-02-11T00:00:00Z" }],
        }),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      );
    });

    const summary = await runSmokeMonitor(
      {
        ENVIRONMENT: "development",
        ANALYTICS_ACCOUNT_ID: "acct_1",
        ANALYTICS_API_TOKEN: "token",
      } as unknown as Env,
      {
        fetchImpl: fetchMock,
      },
    );

    expect(summary.skipped).toBe(false);
    expect(summary.eventCount).toBe(1);
    expect(summary.latestSeenAt).toBe("2026-02-11T00:00:00Z");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
