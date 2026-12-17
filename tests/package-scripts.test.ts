import { existsSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

type PackageJson = {
  scripts?: Record<string, string>;
};

const packageJson = JSON.parse(
  readFileSync("package.json", "utf8"),
) as PackageJson;
const scripts = packageJson.scripts ?? {};

describe("package scripts", () => {
  it("does not reference missing local node script entrypoints", () => {
    const nodeScriptPaths = Object.values(scripts).flatMap((command) => {
      const match = command.match(/node\s+\.\/([^\s]+\.mjs)/);
      return match ? [match[1]] : [];
    });

    expect(nodeScriptPaths.length).toBeGreaterThan(0);
    for (const scriptPath of nodeScriptPaths) {
      if (!scriptPath) {
        throw new Error("Expected a node script path");
      }
      expect(existsSync(scriptPath)).toBe(true);
    }
  });

  it("removes dead operational aliases instead of pointing at missing files", () => {
    expect(scripts).not.toHaveProperty("env:cleanup");
    expect(scripts).not.toHaveProperty("env:cleanup:confirm");
    expect(scripts).not.toHaveProperty("reset:all");
    expect(scripts).not.toHaveProperty("reset:all:staging");
    expect(scripts).not.toHaveProperty("reset:all:yes");
  });

  it("keeps production deployment and admin commands on the base config", () => {
    expect(scripts["deploy:all:production"]).toBe(
      "node ./scripts/deploy-all-workers.mjs --env production",
    );
    expect(scripts["db:create-admin:production"]).toBe(
      "node ./scripts/db/create-admin.mjs --remote",
    );
  });
});
