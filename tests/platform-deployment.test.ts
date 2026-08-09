import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { describe, expect, it } from "vitest";
import {
  buildEnvironmentConfig,
  generatedConfigPath,
  validateEnvironmentConfigs,
} from "../scripts/deploy/environment-config.mjs";
import {
  DEPLOYMENT_ORDER,
  findWranglerConfigs,
  parseArgs,
  parseJsonc,
  parsePendingMigrationNames,
  resolveDeploymentEnvironment,
  resolveMigrationsDirectory,
} from "../scripts/deploy-all-workers.mjs";
import { parseArgs as parseSecretArgs } from "../scripts/env/push-secrets.mjs";

describe("platform deployment safeguards", () => {
  it("keeps every Wrangler config in the reviewed deployment order", () => {
    const actual = readdirSync(".", { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isFile() &&
          entry.name.startsWith("wrangler") &&
          entry.name.endsWith(".jsonc"),
      )
      .map((entry) => entry.name)
      .sort();
    expect([...DEPLOYMENT_ORDER].sort()).toEqual(actual);
    expect(findWranglerConfigs()).toEqual(DEPLOYMENT_ORDER);
  });

  it("fails closed on ambiguous deployment arguments", () => {
    expect(() => parseArgs(["--env="])).toThrow(/requires an environment/i);
    expect(() => parseArgs(["--skp-build"])).toThrow(/unknown argument/i);
    expect(() => parseArgs(["--preflight-only", "--dry-run"])).toThrow(
      /real validation would be skipped/i,
    );
    expect(() => parseArgs(["--", "--env", "staging"])).toThrow(
      /arguments after --/i,
    );
    expect(() => resolveDeploymentEnvironment("")).toThrow(
      /must not be empty/i,
    );
    expect(resolveDeploymentEnvironment("production")).toBeUndefined();
    expect(resolveDeploymentEnvironment("staging")).toBe("staging");
  });

  it("parses JSONC without evaluating JavaScript", () => {
    expect(
      parseJsonc(`{
        // A URL is not a comment.
        "url": "https://staging.polaris.test/path",
        "items": [1, 2,],
      }`),
    ).toEqual({
      url: "https://staging.polaris.test/path",
      items: [1, 2],
    });
    expect(() => parseJsonc("({ value: globalThis.process })")).toThrow();
  });

  it("remaps stateful bindings, DLQs, services, email, and target vars", () => {
    const config = {
      name: "polaris-api",
      d1_databases: [
        {
          binding: "DB",
          database_name: "prod-db",
          database_id: "prod-db-id",
        },
      ],
      kv_namespaces: [{ binding: "APP_KV", id: "prod-kv-id" }],
      r2_buckets: [{ binding: "R2", bucket_name: "prod-bucket" }],
      analytics_engine_datasets: [
        { binding: "METRICS", dataset: "prod-metrics" },
      ],
      queues: {
        producers: [{ binding: "AI_QUEUE", queue: "prod-ai" }],
        consumers: [
          { queue: "prod-api", dead_letter_queue: "prod-api-dead-letter" },
        ],
      },
      services: [{ binding: "AI_SERVICE", service: "prod-ai-service" }],
      send_email: [
        {
          name: "EMAIL",
          allowed_sender_addresses: ["support@prod.polaris.test"],
        },
      ],
      vars: {
        APP_BASE_URL: "https://prod.polaris.test",
        EMAIL_SENDER_ADDRESS: "support@prod.polaris.test",
        ENVIRONMENT: "production",
      },
    };
    const manifest = {
      environment: "staging",
      resources: {
        d1Databases: {
          DB: { database_name: "stage-db", database_id: "stage-db-id" },
        },
        kvNamespaces: { APP_KV: { id: "stage-kv-id" } },
        r2Buckets: { R2: { bucket_name: "stage-bucket" } },
        analyticsEngineDatasets: {
          METRICS: { dataset: "stage-metrics" },
        },
        queues: {
          "prod-ai": "stage-ai",
          "prod-api": "stage-api",
          "prod-api-dead-letter": "stage-api-dead-letter",
        },
        services: { AI_SERVICE: "stage-ai-service" },
        emailSenders: {
          EMAIL: {
            allowed_sender_addresses: ["support@stage.polaris.test"],
          },
        },
      },
      vars: {
        APP_BASE_URL: "https://stage.polaris.test",
        EMAIL_SENDER_ADDRESS: "support@stage.polaris.test",
      },
    };

    const result = buildEnvironmentConfig(
      config,
      manifest,
      "wrangler.api.jsonc",
      "staging",
    );
    expect(result.name).toBe("polaris-api-staging");
    expect(result.env).toBeUndefined();
    expect(result.d1_databases[0]).toMatchObject({
      database_name: "stage-db",
      database_id: "stage-db-id",
    });
    expect(result.queues.consumers[0]).toMatchObject({
      queue: "stage-api",
      dead_letter_queue: "stage-api-dead-letter",
    });
    expect(result.services[0]?.service).toBe("stage-ai-service");
    expect(result.send_email[0]?.allowed_sender_addresses).toEqual([
      "support@stage.polaris.test",
    ]);
    expect(result.vars).toMatchObject({
      APP_BASE_URL: "https://stage.polaris.test",
      EMAIL_SENDER_ADDRESS: "support@stage.polaris.test",
      ENVIRONMENT: "staging",
    });
  });

  it("rejects cross-worker production reuse and target aliasing", () => {
    const configs = [
      {
        configPath: "wrangler.api.jsonc",
        config: {
          name: "polaris-api",
          d1_databases: [
            {
              binding: "DB",
              database_name: "prod-db",
              database_id: "prod-db-id",
            },
          ],
        },
      },
      {
        configPath: "wrangler.ai.jsonc",
        config: {
          name: "polaris-ai",
          queues: { consumers: [{ queue: "prod-ai-queue" }] },
        },
      },
    ];
    const issues = validateEnvironmentConfigs({
      configs,
      environmentName: "staging",
      manifestEnvironment: {
        environment: "staging",
        resources: {
          d1Databases: {
            DB: {
              database_name: "prod-ai-queue",
              database_id: "stage-db-id",
            },
          },
          queues: { "prod-ai-queue": "stage-shared" },
          services: {
            FIRST: "stage-shared-service",
            SECOND: "stage-shared-service",
          },
        },
      },
    });
    expect(issues.join("\n")).toMatch(/must not reuse a production value/i);
    expect(issues.join("\n")).toMatch(/must not share target/i);
  });

  it("keeps the example manifest complete for every current binding", () => {
    const template = readFileSync(
      "config/deployment-resources.example.json",
      "utf8",
    ).replace(
      /<([^>]+)>/gu,
      (_match, label: string) =>
        `staging-${label.replace(/[^a-z0-9]+/giu, "-")}`,
    );
    const configs = findWranglerConfigs().map((configPath) => ({
      configPath,
      config: parseJsonc(readFileSync(configPath, "utf8")),
    }));
    expect(
      validateEnvironmentConfigs({
        configs,
        environmentName: "staging",
        manifestEnvironment: JSON.parse(template).environments.staging,
      }),
    ).toEqual([]);
  });

  it("uses source-root migration configs and parses pending migrations", () => {
    const config = parseJsonc(readFileSync("wrangler.jsonc", "utf8"));
    const stagingPath = generatedConfigPath("wrangler.jsonc", "staging");
    expect(resolveMigrationsDirectory(stagingPath, config)).toBe(
      resolve("drizzle"),
    );
    expect(
      parsePendingMigrationNames(
        "│ 0037_previous.sql │\n│ 0038_next.sql │\n│ 0038_next.sql │",
      ),
    ).toEqual(["0037_previous.sql", "0038_next.sql"]);
  });

  it("requires explicit, isolated secret targets", () => {
    expect(
      parseSecretArgs([
        "--env",
        "staging",
        "--vars-file",
        ".dev.vars.staging",
        "--dry-run",
      ]),
    ).toEqual({
      env: "staging",
      production: false,
      varsFile: ".dev.vars.staging",
      dryRun: true,
    });
    expect(() => parseSecretArgs([])).toThrow(/explicit target/i);
    expect(() => parseSecretArgs(["--env", "production"])).toThrow(
      /top-level Wrangler environment/i,
    );
    expect(() => parseSecretArgs(["--env="])).toThrow(
      /requires an environment/i,
    );
  });
});
