import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

it("applies the same policy at all three console boundaries", async () => {
  const spy = vi.spyOn(console, "error").mockImplementation(() => {});
  const { logger } = await import("~/lib/utils/logger.server");
  const { createLogger } = await import("@workers/shared/logger");
  const { reportError } = await import("~/lib/utils/error-reporting.server");

  const failure = new Error("PrivateFinding", {
    cause: new Error("PrivateCause"),
  });
  failure.name = "PrivateName";
  const metadata: Record<string, unknown> = {
    token: "abc",
    url: "https://polaris.test/private-records/labs/biopsy.pdf?query",
    path: "private-records/labs/biopsy.pdf",
    requestUrl:
      "https://polaris.test/upload/%6danaged-patient/%62earer?privateQuery#privateFragment",
    nested: [
      {
        prompt: "privatePrompt",
        body: "privateBody",
        detail: "Sent to alice@example.com",
      },
    ],
    headers: { arbitrary: "privateHeader" },
    providerResponse: { arbitrary: "privateProviderResponse" },
    reason: failure,
    jobId: "550e8400-e29b-41d4-a716-446655440000",
    when: new Date("2026-01-01T00:00:00Z"),
    counter: 123n,
  };
  metadata.circular = metadata;
  logger.error("processing_failed", failure, metadata);
  createLogger("worker").error("processing_failed", metadata);
  reportError("processing_failed", failure, metadata);

  const calls = spy.mock.calls;
  const app = JSON.parse(calls[0]?.[0]);
  const worker = calls[1]?.[1];
  const reporter = JSON.parse(calls[2]?.[1]);
  expect(app.error).toEqual(reporter.error);
  for (const record of [app.context, worker, reporter.context]) {
    expect(record).toMatchObject({
      token: "[REDACTED]",
      url: "https://polaris.test/[REDACTED]",
      path: "[REDACTED]",
      jobId: metadata.jobId,
      counter: "123",
      when: "2026-01-01T00:00:00.000Z",
      requestUrl: "https://polaris.test/upload/managed-patient/[REDACTED]",
      reason: { name: "Error", message: "[REDACTED]" },
    });
  }
  expect(JSON.stringify(calls)).not.toMatch(
    /private|bearer|alice@example|abc/i,
  );
});
