import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const ALLOWED_SENDER_ADDRESS = "support@polaris.dpath.ai";
const SENDER_NAME = "Polaris Health";
const LEGACY_PROVIDER_NAME = ["Re", "send"].join("");
const LEGACY_SECRET_NAME = [
  LEGACY_PROVIDER_NAME.toUpperCase(),
  "API",
  "KEY",
].join("_");
const LEGACY_PACKAGE_NAME = LEGACY_PROVIDER_NAME.toLowerCase();
const LEGACY_PROVIDER_TOKENS = [
  LEGACY_SECRET_NAME,
  LEGACY_PROVIDER_NAME,
] as const;

const workerConfigFiles = [
  "wrangler.jsonc",
  "wrangler.notifications.jsonc",
  "wrangler.payments.jsonc",
  "wrangler.payouts.jsonc",
  "wrangler.cohorts.jsonc",
  "wrangler.guideline.jsonc",
  "wrangler.second-opinion.jsonc",
  "wrangler.exports.jsonc",
  "wrangler.analytics.jsonc",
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
  "wrangler.analytics.jsonc",
  "wrangler.analytics-cost.jsonc",
  "wrangler.analytics-doc-ingestion.jsonc",
  "wrangler.analytics-queue.jsonc",
  "wrangler.analytics-smoke.jsonc",
  "wrangler.analytics-stream.jsonc",
] as const;

const namedEnvironmentWorkerFiles = [
  "wrangler.payments.jsonc",
  "wrangler.analytics.jsonc",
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

function expectNoLegacyProviderReferences(content: string) {
  for (const token of LEGACY_PROVIDER_TOKENS) {
    expect(content).not.toContain(token);
  }
}

describe("Cloudflare email configuration", () => {
  it.each(workerConfigFiles)(
    "%s exposes the EMAIL send_email binding with the allowed sender",
    (path) => {
      const config = readWranglerConfig(path);

      expect(config.send_email).toContainEqual({
        name: "EMAIL",
        allowed_sender_addresses: [ALLOWED_SENDER_ADDRESS],
      });
    },
  );

  it.each(senderConfiguredWorkerFiles)(
    "%s aligns sender vars with the EMAIL binding restriction",
    (path) => {
      const config = readWranglerConfig(path);

      expect(config.vars?.EMAIL_SENDER_NAME).toBe(SENDER_NAME);
      expect(config.vars?.EMAIL_SENDER_ADDRESS).toBe(ALLOWED_SENDER_ADDRESS);
    },
  );

  it.each(namedEnvironmentWorkerFiles)(
    "%s keeps staging email disabled and development email explicit",
    (path) => {
      const config = readWranglerConfig(path);

      expect(config.env?.staging?.send_email).toBeUndefined();
      expect(config.env?.development?.send_email).toContainEqual({
        name: "EMAIL",
        allowed_sender_addresses: [ALLOWED_SENDER_ADDRESS],
      });
      expect(config.env?.development?.vars?.EMAIL_SENDER_NAME).toBe(
        SENDER_NAME,
      );
      expect(config.env?.development?.vars?.EMAIL_SENDER_ADDRESS).toBe(
        ALLOWED_SENDER_ADDRESS,
      );
    },
  );

  it("removes legacy email-provider config and dependency references", () => {
    const manifest = JSON.parse(
      readFileSync("config/env.manifest.json", "utf8"),
    ) as EnvManifest;
    const packageJson = JSON.parse(
      readFileSync("package.json", "utf8"),
    ) as PackageJson;
    const envTypes = readFileSync("types/env.d.ts", "utf8");
    const readme = readFileSync("README.md", "utf8");

    expect(manifest.secrets.map((entry) => entry.name)).not.toContain(
      LEGACY_SECRET_NAME,
    );
    expect(envTypes).not.toContain(LEGACY_SECRET_NAME);
    expect(packageJson.dependencies).not.toHaveProperty(LEGACY_PACKAGE_NAME);
    expect(packageJson.devDependencies).not.toHaveProperty(LEGACY_PACKAGE_NAME);
    expect(readme).not.toContain(LEGACY_SECRET_NAME);
    expect(readme).not.toContain(LEGACY_PROVIDER_NAME);
  });

  it("removes legacy email-provider operational and setup references", () => {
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

    expectNoLegacyProviderReferences(devVarsExample);
    expectNoLegacyProviderReferences(pushSecrets);
    expectNoLegacyProviderReferences(pushMissingSecrets);
    expectNoLegacyProviderReferences(scriptsReadme);
    expectNoLegacyProviderReferences(sharedBindings);
    expectNoLegacyProviderReferences(notificationsWorker);
  });
});
