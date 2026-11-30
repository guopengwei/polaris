// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { loadManifest } from "../scripts/env/manifest.mjs";
import { distributeSecrets } from "../scripts/env/push-secrets.mjs";

const manifest = loadManifest();
function getWorkerSecretTargets(name: string) {
  return manifest.secrets.find((secret) => secret.name === name)?.targets;
}

type PackageJson = {
  scripts?: Record<string, string>;
};

describe("env push worker secret mappings", () => {
  it("pushes ANALYTICS_API_TOKEN only to the merged analytics worker", () => {
    expect(getWorkerSecretTargets("ANALYTICS_API_TOKEN")).toEqual([
      "wrangler.analytics.jsonc",
    ]);
  });

  it("pushes GEMINI_API_KEY to the pro reports worker", () => {
    expect(
      manifest.secrets
        .filter((s) => s.targets.includes("wrangler.pro-reports.jsonc"))
        .map((s) => s.name),
    ).toEqual(["GEMINI_API_KEY"]);
  });

  it("targets every Gemini-consuming worker for staging enablement", () => {
    expect(getWorkerSecretTargets("GEMINI_API_KEY")).toEqual([
      "wrangler.ai.jsonc",
      "wrangler.deep-search.jsonc",
      "wrangler.doc.jsonc",
      "wrangler.gemini-proxy.jsonc",
      "wrangler.guideline.jsonc",
      "wrangler.jsonc",
      "wrangler.molecular-tumor-board.jsonc",
      "wrangler.notifications.jsonc",
      "wrangler.pro-reports.jsonc",
      "wrangler.second-opinion.jsonc",
      "wrangler.trials.jsonc",
    ]);
  });

  it("only schedules mapped targets and never calls the runner on placeholder input", async () => {
    const calls: string[][] = [];
    const runner = async (
      name: string,
      _value: string,
      env: string,
      target: string,
      dry: boolean,
    ) => {
      calls.push([name, env, target, String(dry)]);
    };
    const options = {
      env: "staging",
      dryRun: true,
      secretNames: ["ANALYTICS_API_TOKEN"],
    };
    await distributeSecrets(
      manifest,
      new Map([["ANALYTICS_API_TOKEN", "fixture"]]),
      options,
      runner,
    );
    expect(calls).toEqual([
      ["ANALYTICS_API_TOKEN", "staging", "wrangler.analytics.jsonc", "true"],
    ]);
    await expect(
      distributeSecrets(
        manifest,
        new Map([["ANALYTICS_API_TOKEN", "replace-with-analytics-api-token"]]),
        options,
        runner,
      ),
    ).rejects.toThrow(/placeholder/);
    expect(calls).toHaveLength(1);
  });

  it("limits a recovery push to its selected Worker and checks names before execution", async () => {
    const values = new Map([["PAYMENT_PROVIDER_API_KEY", "fixture"]]);
    const calls: string[] = [];
    const runner = async (name: string) => {
      calls.push(name);
    };
    const options = {
      env: "staging",
      dryRun: true,
      secretNames: [],
      targetNames: ["wrangler.payments.jsonc"],
    };
    await distributeSecrets(manifest, values, options, runner);
    expect(calls).toEqual(["PAYMENT_PROVIDER_API_KEY"]);
    await expect(
      distributeSecrets(
        manifest,
        values,
        { ...options, targetNames: ["typo"] },
        runner,
      ),
    ).rejects.toThrow(/Unknown secret target/);
    expect(calls).toHaveLength(1);
  });

  it("provides a targeted staging Gemini command", () => {
    const packageJson = JSON.parse(
      readFileSync("package.json", "utf8"),
    ) as PackageJson;

    expect(packageJson.scripts?.["staging:enable-gemini"]).toBe(
      "node ./scripts/env/push-secrets.mjs --env staging --secret GEMINI_API_KEY",
    );
  });
});
