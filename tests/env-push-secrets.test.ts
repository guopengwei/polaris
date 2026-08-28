import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  getWorkerSecretTargets,
  WORKER_SECRETS,
} from "../scripts/env/push-secrets.mjs";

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
    expect(WORKER_SECRETS["wrangler.pro-reports.jsonc"]).toEqual([
      "GEMINI_API_KEY",
    ]);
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

  it("provides a targeted staging Gemini command", () => {
    const packageJson = JSON.parse(
      readFileSync("package.json", "utf8"),
    ) as PackageJson;

    expect(packageJson.scripts?.["staging:enable-gemini"]).toBe(
      "node ./scripts/env/push-secrets.mjs --env staging --secret GEMINI_API_KEY",
    );
  });
});
