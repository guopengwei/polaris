import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@workers/analytics/cost-monitor", () => ({
  runCostCheck: vi.fn(async () => ({ monitor: "cost" })),
}));
vi.mock("@workers/analytics/doc-ingestion-monitor", () => ({
  runDocIngestionCheck: vi.fn(async () => ({ monitor: "doc-ingestion" })),
}));
vi.mock("@workers/analytics/queue-reliability-monitor", () => ({
  runQueueReliabilityCheck: vi.fn(async () => ({ monitor: "queue" })),
}));
vi.mock("@workers/analytics/smoke-monitor", () => ({
  runSmokeMonitor: vi.fn(async () => ({ monitor: "smoke" })),
}));
vi.mock("@workers/analytics/streaming-monitor", () => ({
  runStreamingCheck: vi.fn(async () => ({ monitor: "stream" })),
}));

const { runCostCheck } = await import("@workers/analytics/cost-monitor");
const { runDocIngestionCheck } = await import(
  "@workers/analytics/doc-ingestion-monitor"
);
const { runQueueReliabilityCheck } = await import(
  "@workers/analytics/queue-reliability-monitor"
);
const { runSmokeMonitor } = await import("@workers/analytics/smoke-monitor");
const { runStreamingCheck } = await import(
  "@workers/analytics/streaming-monitor"
);
const analyticsWorker = (await import("@workers/analytics/index")).default;

function scheduled(cron: string): ScheduledController {
  return { cron, scheduledTime: Date.now(), noRetry: vi.fn() };
}

describe("merged analytics worker", () => {
  const env = { ENVIRONMENT: "test" } as unknown as Env;
  const ctx = {} as ExecutionContext;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("dispatches hourly cost cron runs", async () => {
    await analyticsWorker.scheduled?.(scheduled("0 * * * *"), env, ctx);

    expect(runCostCheck).toHaveBeenCalledWith(env);
    expect(runQueueReliabilityCheck).not.toHaveBeenCalled();
    expect(runSmokeMonitor).not.toHaveBeenCalled();
    expect(runStreamingCheck).not.toHaveBeenCalled();
    expect(runDocIngestionCheck).not.toHaveBeenCalled();
  });

  it("dispatches queue, smoke, and streaming checks on the half-hour cron", async () => {
    await analyticsWorker.scheduled?.(scheduled("*/30 * * * *"), env, ctx);

    expect(runQueueReliabilityCheck).toHaveBeenCalledWith(env);
    expect(runSmokeMonitor).toHaveBeenCalledWith(env);
    expect(runStreamingCheck).toHaveBeenCalledWith(env);
    expect(runCostCheck).not.toHaveBeenCalled();
    expect(runDocIngestionCheck).not.toHaveBeenCalled();
  });

  it("dispatches document ingestion checks on the quarter-hour cron", async () => {
    await analyticsWorker.scheduled?.(scheduled("*/15 * * * *"), env, ctx);

    expect(runDocIngestionCheck).toHaveBeenCalledWith(env);
    expect(runCostCheck).not.toHaveBeenCalled();
    expect(runQueueReliabilityCheck).not.toHaveBeenCalled();
  });

  it.each([
    ["/cost", runCostCheck, "cost"],
    ["/queue", runQueueReliabilityCheck, "queue"],
    ["/smoke", runSmokeMonitor, "smoke"],
    ["/stream", runStreamingCheck, "stream"],
    ["/doc-ingestion", runDocIngestionCheck, "doc-ingestion"],
  ])(
    "routes fetch %s to the matching monitor",
    async (path, runner, monitor) => {
      const response = await analyticsWorker.fetch?.(
        new Request(`https://analytics.test${path}`),
        env,
        ctx,
      );

      expect(runner).toHaveBeenCalledWith(env);
      expect(response?.status).toBe(200);
      await expect(response?.json()).resolves.toEqual({
        ok: true,
        monitor,
        summary: { monitor },
      });
    },
  );

  it("returns 404 for unknown monitor fetch routes", async () => {
    const response = await analyticsWorker.fetch?.(
      new Request("https://analytics.test/nope"),
      env,
      ctx,
    );

    expect(response?.status).toBe(404);
    expect(runCostCheck).not.toHaveBeenCalled();
    expect(runQueueReliabilityCheck).not.toHaveBeenCalled();
  });
});
