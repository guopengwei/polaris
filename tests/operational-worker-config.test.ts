import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

type WranglerConfig = {
  send_email?: Array<{
    name?: string;
    allowed_sender_addresses?: string[];
  }>;
  vars?: Record<string, string>;
  triggers?: {
    crons?: string[];
  };
  queues?: {
    consumers?: Array<{
      queue?: string;
      max_retries?: number;
      dead_letter_queue?: string;
      max_concurrency?: number;
    }>;
    producers?: Array<{
      queue?: string;
      binding?: string;
    }>;
  };
  env?: Record<
    string,
    {
      send_email?: Array<{
        name?: string;
        allowed_sender_addresses?: string[];
      }>;
      vars?: Record<string, string>;
    }
  >;
};

function parseJsonc<T>(content: string) {
  return Function(`"use strict"; return (${content});`)() as T;
}

describe("operational worker config", () => {
  it("keeps the payments provider base URL out of production config", () => {
    const config = parseJsonc<WranglerConfig>(
      readFileSync("wrangler.payments.jsonc", "utf8"),
    );

    expect(config.vars?.PAYMENT_PROVIDER_BASE_URL).toBeUndefined();
    expect(config.env?.staging?.vars?.PAYMENT_PROVIDER_BASE_URL).toBe(
      "https://payments.sandbox.example",
    );
    expect(config.env?.development?.vars?.PAYMENT_PROVIDER_BASE_URL).toBe(
      "https://payments.sandbox.example",
    );
  });

  it("repeats non-inheritable email bindings for payment named environments", () => {
    const config = parseJsonc<WranglerConfig>(
      readFileSync("wrangler.payments.jsonc", "utf8"),
    );

    for (const environmentName of ["staging", "development"] as const) {
      expect(config.env?.[environmentName]?.send_email).toContainEqual({
        name: "EMAIL",
        allowed_sender_addresses: ["support@polaris.dpath.ai"],
      });
    }
  });

  it("keeps analytics smoke disabled in production and enabled in non-prod", () => {
    const config = parseJsonc<WranglerConfig>(
      readFileSync("wrangler.analytics.jsonc", "utf8"),
    );

    expect(config.vars?.ANALYTICS_SMOKE_ENABLED).toBe("false");
    expect(config.env?.staging?.vars?.ANALYTICS_SMOKE_ENABLED).toBe("true");
    expect(config.env?.development?.vars?.ANALYTICS_SMOKE_ENABLED).toBe("true");
  });

  it("repeats analytics smoke email bindings in non-production env blocks", () => {
    const config = parseJsonc<WranglerConfig>(
      readFileSync("wrangler.analytics.jsonc", "utf8"),
    );

    for (const environmentName of ["staging", "development"] as const) {
      expect(config.env?.[environmentName]?.send_email).toContainEqual({
        name: "EMAIL",
        allowed_sender_addresses: ["support@polaris.dpath.ai"],
      });
      expect(config.env?.[environmentName]?.vars?.ENVIRONMENT).toBe(
        environmentName,
      );
    }
  });

  it("enables pro-report cron recovery, retries, and dead letters", () => {
    const config = parseJsonc<WranglerConfig>(
      readFileSync("wrangler.pro-reports.jsonc", "utf8"),
    );

    expect(config.triggers?.crons).toContain("*/5 * * * *");
    expect(config.queues?.consumers).toContainEqual(
      expect.objectContaining({
        queue: "polaris-pro-reports-queue",
        max_retries: 5,
        dead_letter_queue: "polaris-pro-reports-dead-letter",
      }),
    );
    expect(config.queues?.producers).toContainEqual({
      queue: "polaris-pro-reports-queue",
      binding: "PRO_REPORTS_QUEUE",
    });
  });
});
