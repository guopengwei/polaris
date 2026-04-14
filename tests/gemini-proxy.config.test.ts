import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const manifest = JSON.parse(
  readFileSync("config/env.manifest.json", "utf8"),
) as {
  secrets: Array<{ name: string }>;
};
const envExample = readFileSync(".dev.vars.example", "utf8");
const pushSecretsScript = readFileSync("scripts/env/push-secrets.mjs", "utf8");
const deployAllScript = readFileSync("scripts/deploy-all-workers.mjs", "utf8");
const wranglerConfig = readFileSync("wrangler.gemini-proxy.jsonc", "utf8");

describe("gemini proxy configuration", () => {
  it("registers PROXY_API_TOKEN as a managed secret", () => {
    expect(manifest.secrets.map((entry) => entry.name)).toContain(
      "PROXY_API_TOKEN",
    );
    expect(envExample).toContain(
      'PROXY_API_TOKEN="replace-with-proxy-api-token"',
    );
  });

  it("pushes the proxy secrets to the new worker", () => {
    expect(pushSecretsScript).toContain(
      '"wrangler.gemini-proxy.jsonc": ["GEMINI_API_KEY", "PROXY_API_TOKEN"]',
    );
  });

  it("includes the worker in deploy-all ordering", () => {
    expect(deployAllScript).toContain('"wrangler.gemini-proxy.jsonc"');
  });

  it("defines a dedicated Wrangler config", () => {
    expect(wranglerConfig).toContain('"name": "polaris-gemini-proxy"');
    expect(wranglerConfig).toContain(
      '"main": "./workers/gemini-proxy/index.ts"',
    );
    expect(wranglerConfig).toContain('"observability": { "enabled": true }');
  });
});
