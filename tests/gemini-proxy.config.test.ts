// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { DEPLOYMENT_ORDER } from "../scripts/deploy-all-workers.mjs";
import { loadManifest, readValues } from "../scripts/env/manifest.mjs";

function parseJsonc(content: string) {
  const withoutLineComments = content.replace(/\/\/.*$/gm, "");
  return JSON.parse(withoutLineComments);
}

const manifest = loadManifest();
const envExample = readValues(readFileSync(".dev.vars.example", "utf8"));
const wranglerConfig = parseJsonc(
  readFileSync("wrangler.gemini-proxy.jsonc", "utf8"),
) as {
  name: string;
  main: string;
  compatibility_date: string;
  observability?: { enabled?: boolean };
  vars?: { ENVIRONMENT?: string };
  env?: {
    staging?: { vars?: { ENVIRONMENT?: string } };
    development?: { vars?: { ENVIRONMENT?: string } };
  };
};

describe("gemini proxy configuration", () => {
  it("registers PROXY_API_TOKEN as a managed secret", () => {
    expect(manifest.secrets.map((entry) => entry.name)).toContain(
      "PROXY_API_TOKEN",
    );
    expect(envExample.get("PROXY_API_TOKEN")).toBe(
      "replace-with-proxy-api-token",
    );
  });

  it("pushes the proxy secrets to the new worker", () => {
    expect(
      manifest.secrets
        .filter((s) => s.targets.includes("wrangler.gemini-proxy.jsonc"))
        .map((s) => s.name),
    ).toEqual(["GEMINI_API_KEY", "PROXY_API_TOKEN"]);
  });

  it("includes the worker in deploy-all ordering", () => {
    expect(DEPLOYMENT_ORDER).toContain("wrangler.gemini-proxy.jsonc");
  });

  it("defines a dedicated Wrangler config", () => {
    expect(wranglerConfig.name).toBe("polaris-gemini-proxy");
    expect(wranglerConfig.main).toBe("./workers/gemini-proxy/index.ts");
    expect(wranglerConfig.compatibility_date).toBe("2026-09-03");
    expect(wranglerConfig.observability?.enabled).toBe(true);
    expect(wranglerConfig.vars?.ENVIRONMENT).toBe("production");
    expect(wranglerConfig.env?.staging?.vars?.ENVIRONMENT).toBe("staging");
    expect(wranglerConfig.env?.development?.vars?.ENVIRONMENT).toBe(
      "development",
    );
  });
});
