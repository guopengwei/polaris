import {
  isAnalyticsQuerySyntaxError,
  notifyAnalyticsQueryFailure,
  parseBoolean,
  parseNumber,
} from "@workers/analytics/utils";
import type { WorkerLogger } from "@workers/shared/logger";
import { describe, expect, it, vi } from "vitest";

function createLoggerMock(): WorkerLogger {
  const logger = {
    scope: "test",
    meta: {},
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    child: vi.fn(),
  } as unknown as WorkerLogger;

  (logger.child as unknown as ReturnType<typeof vi.fn>).mockImplementation(
    () => logger,
  );

  return logger;
}

describe("analytics utils", () => {
  it("parses booleans with safe fallback", () => {
    expect(parseBoolean("true", false)).toBe(true);
    expect(parseBoolean("off", true)).toBe(false);
    expect(parseBoolean(undefined, true)).toBe(true);
    expect(parseBoolean("unexpected", false)).toBe(false);
  });

  it("detects SQL parser/syntax failures", () => {
    expect(
      isAnalyticsQuerySyntaxError("line 1:22 mismatched input 'SELEC'"),
    ).toBe(true);
    expect(
      isAnalyticsQuerySyntaxError(new Error("unknown column double9")),
    ).toBe(true);
    expect(
      isAnalyticsQuerySyntaxError(new Error("upstream gateway timeout")),
    ).toBe(false);
  });

  it("does not classify non-JSON HTML responses as SQL syntax failures", () => {
    expect(
      isAnalyticsQuerySyntaxError(
        new Error(
          "Analytics query returned non-JSON response: Unexpected token '<', \"<!DOCTYPE \"... is not valid JSON",
        ),
      ),
    ).toBe(false);
  });

  it("classifies syntax failures as critical", async () => {
    const alerts = { notify: vi.fn().mockResolvedValue(undefined) };
    const logger = createLoggerMock();

    const result = await notifyAnalyticsQueryFailure({
      alerts,
      logger,
      worker: "analytics-cost",
      error: new Error("line 1:5 mismatched input 'FROMM'"),
      context: { monitor: "cost" },
    });

    expect(result.kind).toBe("analytics.query_syntax_error");
    expect(result.severity).toBe("critical");
    expect(alerts.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        worker: "analytics-cost",
        kind: "analytics.query_syntax_error",
        severity: "critical",
      }),
    );
    expect(logger.error).toHaveBeenCalledTimes(1);
  });

  it("classifies runtime failures as warning", async () => {
    const alerts = { notify: vi.fn().mockResolvedValue(undefined) };
    const logger = createLoggerMock();

    const result = await notifyAnalyticsQueryFailure({
      alerts,
      logger,
      worker: "analytics-doc-ingestion",
      error: new Error("Analytics query failed (502): upstream timeout"),
      context: { monitor: "doc-ingestion" },
    });

    expect(result.kind).toBe("analytics.query_failed");
    expect(result.severity).toBe("warning");
    expect(alerts.notify).toHaveBeenCalledWith(
      expect.objectContaining({
        worker: "analytics-doc-ingestion",
        kind: "analytics.query_failed",
        severity: "warning",
      }),
    );
    expect(logger.error).toHaveBeenCalledTimes(1);
  });

  it("falls back to numeric defaults", () => {
    expect(parseNumber(undefined, 5)).toBe(5);
    expect(parseNumber("2.5", 0)).toBe(2.5);
    expect(parseNumber("", 9)).toBe(9);
  });
});
