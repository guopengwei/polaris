// @vitest-environment node
import { runAnalyticsCron } from "@workers/analytics";
import appWorker from "@workers/app";
import { normaliseSecondOpinionLanguage } from "@workers/second-opinion/serialize";
import {
  invokeLlmJobMirrorHook,
  type LlmJobRow,
} from "@workers/shared/llm-jobs/mirror";
import { afterEach, expect, it, vi } from "vitest";

const { handle } = vi.hoisted(() => ({ handle: vi.fn() }));
vi.mock("react-router", async (original) => ({
  ...(await original<typeof import("react-router")>()),
  createRequestHandler: () => handle,
}));
afterEach(() => {
  vi.restoreAllMocks();
  handle.mockReset();
});

it("reports a request failure once with validated correlation and completes the 500 response", async () => {
  const sensitive = "Jane Patient's unreleased report";
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const writeDataPoint = vi.fn();
  const env = { METRICS: { writeDataPoint } } as unknown as Env;
  const request = new Request("https://app.test/dashboard", {
    headers: {
      "cf-ray": "7f4a8d9c0b1e2f3a-SJC",
      "x-trace-id": "4bf92f3577b34da6a3ce929d0e0e4736",
    },
  });
  handle.mockRejectedValue(new TypeError(sensitive));
  const response = await appWorker.fetch(
    request as Parameters<typeof appWorker.fetch>[0],
    env,
    {} as ExecutionContext,
  );
  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ code: "internal_server_error" });
  expect(log).toHaveBeenCalledTimes(1);
  expect(log).toHaveBeenCalledWith(
    "Unhandled app worker request error",
    expect.objectContaining({
      scope: "app-worker",
      level: "error",
      requestId: request.headers.get("cf-ray"),
      traceId: request.headers.get("x-trace-id"),
      error: { name: "TypeError", message: "[REDACTED]" },
    }),
  );
  expect(writeDataPoint).toHaveBeenCalledTimes(1);
  expect(
    JSON.stringify([log.mock.calls, writeDataPoint.mock.calls]),
  ).not.toContain(sensitive);
});

it("handles an unknown schedule and language without logging their input", async () => {
  const log = vi.spyOn(console, "warn").mockImplementation(() => {});
  await runAnalyticsCron("Private appointment", {} as Env);
  expect(normaliseSecondOpinionLanguage("Private appointment")).toBe("en");
  expect(log.mock.calls.map(([, meta]) => [meta.scope, meta.level])).toEqual([
    ["analytics-worker", "warn"],
    ["second-opinion-worker", "warn"],
  ]);
  expect(JSON.stringify(log.mock.calls)).not.toContain("Private appointment");
});

it("keeps mirror failure callbacks and throw mode while redacting fallback and injected diagnostics", async () => {
  const error = new Error("private clinical finding");
  const hook = { onFailed: vi.fn().mockRejectedValue(error) };
  const job = { id: "private clinical finding", worker: "ai" } as LlmJobRow;
  const onError = vi.fn();
  const sink = vi.spyOn(console, "error").mockImplementation(() => {});
  const injected = { error: vi.fn() };
  await invokeLlmJobMirrorHook(hook, "onFailed", { job }, { onError });
  await invokeLlmJobMirrorHook(
    hook,
    "onFailed",
    { job },
    { onError, logger: injected },
  );
  await expect(
    invokeLlmJobMirrorHook(
      hook,
      "onFailed",
      { job },
      { onError, mode: "throw" },
    ),
  ).rejects.toBe(error);
  expect(onError).toHaveBeenCalledTimes(3);
  expect(onError).toHaveBeenCalledWith({ hookName: "onFailed", job, error });
  expect(sink).toHaveBeenCalledTimes(1);
  expect(injected.error).toHaveBeenCalledTimes(1);
  expect(
    JSON.stringify([sink.mock.calls, injected.error.mock.calls]),
  ).not.toContain("private clinical finding");
});
