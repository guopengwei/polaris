import { createAlertDispatcher } from "@workers/shared/alerts";
import type { Env, SendEmailBinding } from "@workers/shared/bindings";
import { describe, expect, it, vi } from "vitest";
import type { Logger } from "~/lib/observability/logger";

function createLoggerStub(): Logger {
  return {
    scope: "test",
    meta: {},
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    critical: vi.fn(),
    error: vi.fn(),
    child() {
      return this;
    },
  };
}

describe("createAlertDispatcher", () => {
  it("returns a no-op dispatcher when EMAIL is missing", async () => {
    const logger = createLoggerStub();
    const dispatcher = createAlertDispatcher(
      {} as Env,
      logger,
      "analytics-cost",
    );

    await dispatcher.notify({
      worker: "analytics-cost",
      severity: "warning",
      message: "threshold exceeded",
    });

    expect(logger.debug).toHaveBeenCalledWith(
      "Alert dispatcher noop (missing EMAIL binding)",
      expect.objectContaining({
        worker: "analytics-cost",
      }),
    );
  });

  it("sends alert emails through the Cloudflare EMAIL binding", async () => {
    const sendMock = vi.fn().mockResolvedValue({ messageId: "email-5" });
    const logger = createLoggerStub();
    const env = {
      EMAIL: { send: sendMock } as SendEmailBinding,
      EMAIL_SENDER_NAME: "Polaris Health",
      EMAIL_SENDER_ADDRESS: "support@example.com",
    } as Env;

    const dispatcher = createAlertDispatcher(env, logger, "analytics-cost");
    await dispatcher.notify({
      worker: "analytics-cost",
      severity: "critical",
      message: "threshold exceeded",
      context: { totalCostUsd: 101.2 },
    });

    expect(sendMock).toHaveBeenCalledOnce();
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "daniel.w@dpath.ai",
        subject: expect.stringContaining("[CRITICAL] analytics-cost"),
      }),
    );
  });

  it("logs a warning and swallows send failures", async () => {
    const sendMock = vi
      .fn()
      .mockRejectedValue(new Error("E_RATE_LIMIT_EXCEEDED"));
    const logger = createLoggerStub();
    const env = {
      EMAIL: { send: sendMock } as SendEmailBinding,
    } as Env;

    const dispatcher = createAlertDispatcher(env, logger, "analytics-cost");
    await dispatcher.notify({
      worker: "analytics-cost",
      severity: "warning",
      message: "threshold exceeded",
    });

    expect(logger.warn).toHaveBeenCalledWith(
      "Failed to deliver alert email",
      expect.objectContaining({
        worker: "analytics-cost",
        error: "E_RATE_LIMIT_EXCEEDED",
      }),
    );
  });
});
