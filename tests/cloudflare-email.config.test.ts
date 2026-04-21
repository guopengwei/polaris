import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const ALLOWED_SENDER_ADDRESS = "support@polaris.dpath.ai";
const SENDER_NAME = "Polaris Health";
const LEGACY_RESEND_TOKENS = ["RESEND_API_KEY", "Resend"] as const;

const workerConfigFiles = [
  "wrangler.jsonc",
  "wrangler.notifications.jsonc",
  "wrangler.payments.jsonc",
  "wrangler.payouts.jsonc",
  "wrangler.cohorts.jsonc",
  "wrangler.guideline.jsonc",
  "wrangler.second-opinion.jsonc",
  "wrangler.exports.jsonc",
  "wrangler.analytics-cost.jsonc",
  "wrangler.analytics-doc-ingestion.jsonc",
  "wrangler.analytics-queue.jsonc",
  "wrangler.analytics-smoke.jsonc",
  "wrangler.analytics-stream.jsonc",
] as const;

const senderConfiguredWorkerFiles = [
  "wrangler.jsonc",
  "wrangler.notifications.jsonc",
  "wrangler.payments.jsonc",
  "wrangler.payouts.jsonc",
  "wrangler.cohorts.jsonc",
  "wrangler.guideline.jsonc",
  "wrangler.second-opinion.jsonc",
  "wrangler.exports.jsonc",
  "wrangler.analytics-cost.jsonc",
  "wrangler.analytics-doc-ingestion.jsonc",
  "wrangler.analytics-queue.jsonc",
  "wrangler.analytics-smoke.jsonc",
  "wrangler.analytics-stream.jsonc",
] as const;

const namedEnvironmentWorkerFiles = [
  "wrangler.analytics-cost.jsonc",
  "wrangler.analytics-doc-ingestion.jsonc",
  "wrangler.analytics-queue.jsonc",
  "wrangler.analytics-smoke.jsonc",
  "wrangler.analytics-stream.jsonc",
] as const;

type WranglerConfig = {
  send_email?: Array<{
    name?: string;
    allowed_sender_addresses?: string[];
  }>;
  vars?: Record<string, string>;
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

type EnvManifest = {
  secrets: Array<{ name: string }>;
};

type PackageJson = {
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
};

function parseJsonc<T>(content: string) {
  return Function(`"use strict"; return (${content});`)() as T;
}

function readWranglerConfig(path: (typeof workerConfigFiles)[number]) {
  return parseJsonc<WranglerConfig>(readFileSync(path, "utf8"));
}

function expectNoLegacyResendReferences(content: string) {
  for (const token of LEGACY_RESEND_TOKENS) {
    expect(content).not.toContain(token);
  }
}

describe("Cloudflare email configuration", () => {
  it.each(
    workerConfigFiles,
  )("%s exposes the EMAIL send_email binding with the allowed sender", (path) => {
    const config = readWranglerConfig(path);

    expect(config.send_email).toContainEqual({
      name: "EMAIL",
      allowed_sender_addresses: [ALLOWED_SENDER_ADDRESS],
    });
  });

  it.each(
    senderConfiguredWorkerFiles,
  )("%s aligns sender vars with the EMAIL binding restriction", (path) => {
    const config = readWranglerConfig(path);

    expect(config.vars?.EMAIL_SENDER_NAME).toBe(SENDER_NAME);
    expect(config.vars?.EMAIL_SENDER_ADDRESS).toBe(ALLOWED_SENDER_ADDRESS);
  });

  it.each(
    namedEnvironmentWorkerFiles,
  )("%s repeats non-inheritable email config in named environments", (path) => {
    const config = readWranglerConfig(path);

    for (const environmentConfig of Object.values(config.env ?? {})) {
      expect(environmentConfig.send_email).toContainEqual({
        name: "EMAIL",
        allowed_sender_addresses: [ALLOWED_SENDER_ADDRESS],
      });
      expect(environmentConfig.vars?.EMAIL_SENDER_NAME).toBe(SENDER_NAME);
      expect(environmentConfig.vars?.EMAIL_SENDER_ADDRESS).toBe(
        ALLOWED_SENDER_ADDRESS,
      );
    }
  });

  it("removes Resend-specific config and dependency references", () => {
    const manifest = JSON.parse(
      readFileSync("config/env.manifest.json", "utf8"),
    ) as EnvManifest;
    const packageJson = JSON.parse(
      readFileSync("package.json", "utf8"),
    ) as PackageJson;
    const envTypes = readFileSync("types/env.d.ts", "utf8");
    const readme = readFileSync("README.md", "utf8");

    expect(manifest.secrets.map((entry) => entry.name)).not.toContain(
      "RESEND_API_KEY",
    );
    expect(envTypes).not.toContain("RESEND_API_KEY");
    expect(packageJson.dependencies).not.toHaveProperty("resend");
    expect(packageJson.devDependencies).not.toHaveProperty("resend");
    expect(readme).not.toContain("RESEND_API_KEY");
    expect(readme).not.toContain("Resend");
  });

  it("removes Resend-specific operational and setup references", () => {
    const devVarsExample = readFileSync(".dev.vars.example", "utf8");
    const pushSecrets = readFileSync("scripts/env/push-secrets.mjs", "utf8");
    const pushMissingSecrets = readFileSync(
      "scripts/env/push-missing-secrets.sh",
      "utf8",
    );
    const scriptsReadme = readFileSync("scripts/README.md", "utf8");
    const sharedBindings = readFileSync("workers/shared/bindings.ts", "utf8");
    const notificationsWorker = readFileSync(
      "workers/notifications/index.ts",
      "utf8",
    );

    expectNoLegacyResendReferences(devVarsExample);
    expectNoLegacyResendReferences(pushSecrets);
    expectNoLegacyResendReferences(pushMissingSecrets);
    expectNoLegacyResendReferences(scriptsReadme);
    expectNoLegacyResendReferences(sharedBindings);
    expectNoLegacyResendReferences(notificationsWorker);
  });
});
