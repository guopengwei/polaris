import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  buildDeployArgs,
  DEPLOYMENT_ORDER,
  findConfigsMissingEnvironment,
  findWranglerConfigs,
  mergeAppBuildEnvironment,
  parseJsonc,
  prepareAppBuildConfig,
  resolveDeploymentEnvironment,
} from "../scripts/deploy-all-workers.mjs";

describe("deploy-all-workers script", () => {
  it("keeps every Wrangler config in the explicit deployment order", () => {
    const actualConfigs = readdirSync(".", { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isFile() &&
          entry.name.startsWith("wrangler") &&
          entry.name.endsWith(".jsonc"),
      )
      .map((entry) => entry.name)
      .sort();

    const v2 = findWranglerConfigs("v2");
    expect(v2).toEqual([
      "wrangler.workflows.jsonc",
      "wrangler.v2.jsonc",
      "wrangler.ops.jsonc",
    ]);
    expect([...DEPLOYMENT_ORDER, ...v2].sort()).toEqual(actualConfigs);
    expect(() => findWranglerConfigs("unknown")).toThrow();
    expect(() =>
      findWranglerConfigs(
        "v2",
        actualConfigs.slice(1).concat("wrangler.other.jsonc"),
      ),
    ).toThrow();
    expect(() =>
      findWranglerConfigs(
        "v2",
        actualConfigs.filter((n) => n !== "wrangler.ops.jsonc"),
      ),
    ).toThrow();
  });

  it("deploys second-opinion before the main app", () => {
    expect(
      DEPLOYMENT_ORDER.indexOf("wrangler.second-opinion.jsonc"),
    ).toBeLessThan(DEPLOYMENT_ORDER.indexOf("wrangler.jsonc"));
  });

  it("normalizes production to the top-level Wrangler config", () => {
    expect(resolveDeploymentEnvironment(undefined)).toBeUndefined();
    expect(resolveDeploymentEnvironment("production")).toBeUndefined();
    expect(resolveDeploymentEnvironment("staging")).toBe("staging");
  });

  it("flags configs that do not define the requested named environment", () => {
    expect(
      findConfigsMissingEnvironment(
        ["wrangler.analytics.jsonc", "wrangler.jsonc"],
        "staging",
      ),
    ).toEqual([]);
  });

  it("always deploys with an explicit Wrangler config path", () => {
    expect(buildDeployArgs("wrangler.jsonc", "staging")).toEqual([
      "exec",
      "wrangler",
      "deploy",
      "--config",
      "build/server/wrangler.json",
      "--env",
      "staging",
    ]);
  });

  it("keeps non-app workers on their source Wrangler configs", () => {
    expect(buildDeployArgs("wrangler.doc.jsonc", "staging")).toEqual([
      "exec",
      "wrangler",
      "deploy",
      "--config",
      "wrangler.doc.jsonc",
      "--env",
      "staging",
    ]);
  });

  it("copies the selected source environment into the generated app config", () => {
    const merged = mergeAppBuildEnvironment(
      {
        name: "polaris-app",
        env: {
          staging: {
            name: "polaris-app-staging",
            d1_databases: [{ database_name: "polaris-staging-db" }],
          },
        },
      },
      {
        name: "polaris-app",
        main: "index.js",
        d1_databases: [{ database_name: "polaris-prod-db" }],
      },
      "staging",
    );

    expect(merged.main).toBe("index.js");
    expect(merged.d1_databases).toEqual([{ database_name: "polaris-prod-db" }]);
    expect(merged.env).toEqual({
      staging: {
        name: "polaris-app-staging",
        d1_databases: [{ database_name: "polaris-staging-db" }],
      },
    });
  });

  it("exposes generated app environment preparation to release tooling", () => {
    expect(prepareAppBuildConfig).toBeTypeOf("function");
  });

  it("orders configs according to the explicit dependency list", () => {
    const ordered = findWranglerConfigs();

    expect(ordered).toHaveLength(19);
    expect(ordered[0]).toBe("wrangler.guideline.jsonc");
    expect(ordered.indexOf("wrangler.second-opinion.jsonc")).toBeLessThan(
      ordered.indexOf("wrangler.jsonc"),
    );
    expect(ordered).toContain("wrangler.molecular-tumor-board.jsonc");
    expect(ordered).toContain("wrangler.case-refresh.jsonc");
    expect(ordered).toContain("wrangler.cleanup.jsonc");
  });

  it("keeps every staging binding isolated from production resources", () => {
    const configs = findWranglerConfigs().map((path) => ({
      path,
      config: parseJsonc(readFileSync(path, "utf8")),
    }));
    const stagingJson = JSON.stringify(
      configs.map(({ path, config }) => ({
        path,
        staging: config.env.staging,
      })),
    );

    expect(stagingJson).not.toContain("polaris-prod");
    expect(stagingJson).not.toContain("https://polaris.dpath.ai");
    expect(stagingJson).not.toContain("pk_live_");
    expect(stagingJson).not.toContain("admin_ops_prod");

    const d1Bindings = configs.flatMap(
      ({ config }) => config.env.staging.d1_databases ?? [],
    );
    const kvBindings = configs.flatMap(
      ({ config }) => config.env.staging.kv_namespaces ?? [],
    );
    const r2Bindings = configs.flatMap(
      ({ config }) => config.env.staging.r2_buckets ?? [],
    );
    const queueNames = configs.flatMap(({ config }) => [
      ...(config.env.staging.queues?.producers ?? []),
      ...(config.env.staging.queues?.consumers ?? []),
    ]);
    const serviceNames = configs.flatMap(
      ({ config }) => config.env.staging.services ?? [],
    );

    expect(new Set(d1Bindings.map((binding) => binding.database_name))).toEqual(
      new Set(["polaris-staging-db"]),
    );
    expect([
      ...new Set(d1Bindings.map((binding) => binding.database_id)),
    ]).toHaveLength(1);
    expect([...new Set(kvBindings.map((binding) => binding.id))]).toHaveLength(
      1,
    );
    expect(new Set(r2Bindings.map((binding) => binding.bucket_name))).toEqual(
      new Set(["polaris-staging-storage"]),
    );
    expect(queueNames.every(({ queue }) => queue.endsWith("-staging"))).toBe(
      true,
    );
    expect(
      serviceNames.every(({ service }) => service.endsWith("-staging")),
    ).toBe(true);
    expect(
      configs.every(
        ({ config }) => config.env.staging.send_email === undefined,
      ),
    ).toBe(true);
    expect(
      configs
        .filter(({ config }) => (config.routes?.length ?? 0) > 0)
        .every(({ config }) => config.env.staging.routes?.length === 0),
    ).toBe(true);

    const analyticsConfigs = configs.filter(({ path }) =>
      path.startsWith("wrangler.analytics"),
    );
    expect(analyticsConfigs.map(({ path }) => path)).toEqual([
      "wrangler.analytics.jsonc",
    ]);
    expect(
      analyticsConfigs.every(
        ({ config }) => config.env.staging.triggers?.crons?.length === 0,
      ),
    ).toBe(true);

    const app = configs.find(({ path }) => path === "wrangler.jsonc")?.config;
    expect(app.env.staging.name).toBe("polaris-app-staging");
    expect(app.env.staging.vars.APP_BASE_URL).toBe(
      "https://polaris-app-staging.dpathsg.workers.dev",
    );
    expect(app.env.staging.vars.BETTER_AUTH_URL).toBe(
      "https://polaris-app-staging.dpathsg.workers.dev",
    );
    expect(app.env.staging.vars.ALLOWED_ORIGINS).toBe(
      "https://polaris-app-staging.dpathsg.workers.dev",
    );
  });
});
