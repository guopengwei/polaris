// @vitest-environment node
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { generate } from "../scripts/env/generate.mjs";
import {
  checkValues,
  loadManifest,
  parseManifest,
  readValues,
  workerCoverage,
} from "../scripts/env/manifest.mjs";

const manifest = loadManifest();
it("requires each Wrangler target to declare its secret recipients, including empty scopes", () => {
  const matrix = workerCoverage(manifest);
  expect(matrix).toHaveLength(19);
  expect(
    matrix.find(({ target }) => target === "wrangler.pdf.jsonc")?.secrets,
  ).toEqual([]);
  expect(
    matrix.find(({ target }) => target === "wrangler.jsonc")?.environments
      .staging,
  ).toContain("FREE_TRIAL_CREDITS");
  expect(() =>
    parseManifest({
      ...manifest,
      vars: [...manifest.vars, manifest.secrets[0]],
    }),
  ).toThrow();
  expect(() => parseManifest({ ...manifest, targets: [] })).toThrow();
  expect(() =>
    workerCoverage({
      ...manifest,
      vars: manifest.vars.filter(({ name }) => name !== "CREDIT_PRICE_CENTS"),
    }),
  ).toThrow(/CREDIT_PRICE_CENTS/);
});
it("accepts absent optional gates and checks percent, typed fields, and placeholders without leaking values", () => {
  const example = readValues(readFileSync(".dev.vars.example", "utf8"));
  for (const secret of manifest.secrets)
    example.set(secret.name, "fixture-value");
  for (const version of [3, 4, 5])
    example.delete(`TRIAL_CANDIDATE_ASSESSMENT_V${version}_STAGING`);
  expect(checkValues(manifest, example).errors).toEqual([]);
  example.set("RUN_ALL_ORCHESTRATION_V2_PERCENT", "101");
  example.set("GEMINI_API_KEY", "replace-with-gemini-api-key");
  example.set("SESSION_MAX_AGE_SECONDS", "0");
  expect(checkValues(manifest, example).errors.sort()).toEqual([
    "Invalid GEMINI_API_KEY",
    "Invalid RUN_ALL_ORCHESTRATION_V2_PERCENT",
    "Invalid SESSION_MAX_AGE_SECONDS",
  ]);
  expect(readValues("TEST=abc#123").get("TEST")).toBe("abc#123");
  expect(readValues('TEST="a\\nb"').get("TEST")).toBe("a\\nb");
  expect(readValues('TEST="value#literal" # comment').get("TEST")).toBe(
    "value#literal",
  );
});
it("detects generated drift without rewriting the stale file", () => {
  const root = mkdtempSync(join(tmpdir(), "polaris-env-"));
  try {
    mkdirSync(join(root, "config"));
    mkdirSync(join(root, "app/lib/config"), { recursive: true });
    for (const path of ["config/env.manifest.json", ...manifest.targets])
      cpSync(path, join(root, path));
    generate(root);
    generate(root, true);
    writeFileSync(join(root, ".dev.vars.example"), "out of date");
    expect(() => generate(root, true)).toThrow(/Generated file differs/);
    expect(readFileSync(join(root, ".dev.vars.example"), "utf8")).toBe(
      "out of date",
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
