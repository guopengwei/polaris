import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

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

    execFileSync(
      "pnpm",
      [
        "exec",
        "wrangler",
        "deploy",
        "--dry-run",
        "--config",
        "wrangler.guideline.jsonc",
        "--outdir",
        outDir,
      ],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          NO_COLOR: "1",
          WRANGLER_LOG_PATH: ".wrangler/logs",
        },
        stdio: "pipe",
      },
    );

    const bundle = readFileSync(join(outDir, "index.js"), "utf8");

    expect(bundle).not.toContain("import.meta.glob");
  }, 30_000);
});
