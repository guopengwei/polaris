import { readdirSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  buildDeployArgs,
  DEPLOYMENT_ORDER,
  findConfigsMissingEnvironment,
  findWranglerConfigs,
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

    expect([...DEPLOYMENT_ORDER].sort()).toEqual(actualConfigs);
  });

  it("deploys second-opinion before the main app", () => {
    expect(
      DEPLOYMENT_ORDER.indexOf("wrangler.second-opinion.jsonc"),
    ).toBeLessThan(DEPLOYMENT_ORDER.indexOf("wrangler.jsonc"));
  });

  it("deploys the merged analytics worker before legacy analytics monitors during overlap", () => {
    expect(DEPLOYMENT_ORDER.indexOf("wrangler.analytics.jsonc")).toBeLessThan(
      DEPLOYMENT_ORDER.indexOf("wrangler.analytics-cost.jsonc"),
    );
  });

  it("normalizes production to the top-level Wrangler config", () => {
    expect(resolveDeploymentEnvironment(undefined)).toBeUndefined();
    expect(resolveDeploymentEnvironment("production")).toBeUndefined();
    expect(resolveDeploymentEnvironment("staging")).toBe("staging");
  });

  it("flags configs that do not define the requested named environment", () => {
    expect(
      findConfigsMissingEnvironment(
        ["wrangler.analytics-smoke.jsonc", "wrangler.jsonc"],
        "staging",
      ),
    ).toEqual(["wrangler.jsonc"]);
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

  it("orders configs according to the explicit dependency list", () => {
    const ordered = findWranglerConfigs();

    expect(ordered[0]).toBe("wrangler.guideline.jsonc");
    expect(ordered.indexOf("wrangler.second-opinion.jsonc")).toBeLessThan(
      ordered.indexOf("wrangler.jsonc"),
    );
    expect(ordered).toContain("wrangler.molecular-tumor-board.jsonc");
    expect(ordered).toContain("wrangler.cleanup.jsonc");
  });
});
