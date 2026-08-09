import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const require = createRequire(import.meta.url);
const wranglerCliPath = require.resolve("wrangler");
const PROXY_ENVIRONMENT_VARIABLES = [
  "ALL_PROXY",
  "HTTPS_PROXY",
  "HTTP_PROXY",
  "all_proxy",
  "https_proxy",
  "http_proxy",
] as const;

describe("guideline worker bundle", () => {
  let outDir: string | null = null;

  afterEach(() => {
    if (outDir) {
      rmSync(outDir, { force: true, recursive: true });
      outDir = null;
    }
  });

  it("does not ship Vite-only glob imports", () => {
    outDir = mkdtempSync(join(tmpdir(), "polaris-guideline-worker-"));
    const wranglerEnvironment: NodeJS.ProcessEnv = {
      ...process.env,
      CI: "true",
      NO_COLOR: "1",
      WRANGLER_LOG_PATH: join(outDir, "wrangler.log"),
      WRANGLER_SEND_METRICS: "false",
      XDG_CACHE_HOME: join(outDir, "cache"),
      XDG_CONFIG_HOME: join(outDir, "config"),
      XDG_DATA_HOME: join(outDir, "data"),
    };
    for (const variableName of PROXY_ENVIRONMENT_VARIABLES) {
      delete wranglerEnvironment[variableName];
    }

    execFileSync(
      process.execPath,
      [
        wranglerCliPath,
        "deploy",
        "--dry-run",
        "--env=",
        "--config",
        "wrangler.guideline.jsonc",
        "--outdir",
        outDir,
      ],
      {
        cwd: process.cwd(),
        env: wranglerEnvironment,
        stdio: "pipe",
      },
    );

    const bundle = readFileSync(join(outDir, "index.js"), "utf8");

    expect(bundle).not.toContain("import.meta.glob");
  }, 30_000);
});
