import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import { expect, it } from "vitest";

it("reports shared route assets once and retains whole-build CSS accounting", () => {
  const cwd = mkdtempSync(join(tmpdir(), "polaris-route-budget-"));
  try {
    const dir = join(cwd, "build", "client", "assets");
    mkdirSync(dir, { recursive: true });
    const ids = [
      "routes/index",
      ...["assistant", "index", "support", "reports"].map(
        (route) => `routes/dashboard/${route}`,
      ),
      "routes/admin/dashboard",
    ];
    const shared = "/assets/shared.js";
    const entry = { module: shared, imports: [shared] };
    const routes = Object.fromEntries(
      ids.map((id) => [id, { id, parentId: "root", ...entry }]),
    );
    writeFileSync(
      join(dir, "manifest-fixture.js"),
      `window.__reactRouterManifest=${JSON.stringify({ entry, routes: { root: { id: "root", ...entry }, ...routes } })};`,
    );
    writeFileSync(join(dir, "shared.js"), "export {}");
    writeFileSync(join(dir, "orphan.css"), "p{}");
    const result = spawnSync(
      process.execPath,
      [resolve("scripts/perf/check-route-budgets.mjs"), "--json"],
      { cwd, encoding: "utf8" },
    );
    expect(result.status).toBe(0);
    const report = JSON.parse(result.stdout);
    expect(report.commonAssets.sort()).toEqual(["/assets/orphan.css", shared]);
    for (const id of ids) {
      expect(report.routes[id]).toMatchObject({
        chain: ["root", id],
        javascriptFiles: 1,
        javascriptGzipBytes: gzipSync("export {}").length,
        cssGzipBytes: gzipSync("p{}").length,
      });
    }
    expect(report.failures).toEqual([]);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
