/** @vitest-environment node */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";
import { expect, it } from "vitest";
import catalog from "../config/architecture.json";
import { clientArchitectureGuard } from "../scripts/quality/check-architecture.mjs";

it("allows erased locale types and rejects direct and dynamically loaded locale values in emitted client code", async () => {
  const root = mkdtempSync(join(tmpdir(), "polaris-locale-boundary-"));
  try {
    mkdirSync(join(root, "app/lib/i18n/locales"), { recursive: true });
    mkdirSync(join(root, "config"));
    writeFileSync(
      join(root, "config/architecture.json"),
      JSON.stringify(catalog),
    );
    writeFileSync(
      join(root, "app/lib/i18n/locales/en.ts"),
      'export const en = { title: "test" };',
    );
    const entry = join(root, "app/entry.ts");
    function bundle(source: string) {
      writeFileSync(entry, source);
      return build({
        root,
        configFile: false,
        logLevel: "silent",
        plugins: [clientArchitectureGuard(root)],
        build: {
          write: false,
          lib: { entry, formats: ["es"], fileName: "entry" },
        },
      });
    }
    const module = "./lib/i18n/locales/en";
    await expect(
      bundle(
        `import { type en } from "${module}"; export const title: typeof en.title = "fixture";`,
      ),
    ).resolves.toBeDefined();
    for (const source of [
      `export { en } from "${module}";`,
      `export const getCopy = () => import("${module}");`,
    ]) {
      await expect(bundle(source)).rejects.toThrow(
        "app/lib/i18n/locales/en.ts",
      );
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
