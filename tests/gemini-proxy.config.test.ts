import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { DEPLOYMENT_ORDER } from "../scripts/deploy-all-workers.mjs";
import { WORKER_SECRETS } from "../scripts/env/push-secrets.mjs";

type EnvManifest = {
  secrets: Array<{ name: string }>;
};

function parseEnv(content: string) {
  const map = new Map<string, string>();
  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0 || line.startsWith("#")) {
      continue;
    }
    const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!match) {
      continue;
    }
    const key = match[1] ?? "";
    const rawValue = match[2] ?? "";
    let value = rawValue.trim();
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    map.set(key, value);
  }
  return map;
}

function parseJsonc(content: string) {
  const withoutLineComments = content.replace(/\/\/.*$/gm, "");
  return JSON.parse(withoutLineComments);
}

const manifest = JSON.parse(
  readFileSync("config/env.manifest.json", "utf8"),
) as EnvManifest;
const envExample = parseEnv(readFileSync(".dev.vars.example", "utf8"));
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
    expect(WORKER_SECRETS["wrangler.gemini-proxy.jsonc"]).toEqual([
      "GEMINI_API_KEY",
      "PROXY_API_TOKEN",
    ]);
  });

  it("includes the worker in deploy-all ordering", () => {
    expect(DEPLOYMENT_ORDER).toContain("wrangler.gemini-proxy.jsonc");
  });

  it("defines a dedicated Wrangler config", () => {
    expect(wranglerConfig.name).toBe("polaris-gemini-proxy");
    expect(wranglerConfig.main).toBe("./workers/gemini-proxy/index.ts");
    expect(wranglerConfig.compatibility_date).toBe("2025-04-04");
    expect(wranglerConfig.observability?.enabled).toBe(true);
    expect(wranglerConfig.vars?.ENVIRONMENT).toBe("production");
    expect(wranglerConfig.env?.staging?.vars?.ENVIRONMENT).toBe("staging");
    expect(wranglerConfig.env?.development?.vars?.ENVIRONMENT).toBe(
      "development",
    );
  });
});
