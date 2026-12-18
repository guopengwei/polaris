// @vitest-environment node

import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import matrix from "../config/quality-gates.json";
import {
  assertResults,
  assertRevision,
} from "../scripts/quality/check-required-gates.mjs";

const results = (browser: string) =>
  Object.fromEntries([
    ...matrix.requiredCore.map((name) => [name, { result: "success" }]),
    ["staging-browser", { result: browser }],
  ]);

it.each([
  ["verify", "pull_request", "https://staging.test", "skipped"],
  ["verify", "push", "", "skipped"],
  ["verify", "push", "https://staging.test", "skipped"],
  ["verify", "workflow_dispatch", "https://staging.test", "success"],
])("checks %s for %s with staging %s", (mode, event, stagingUrl, browser) => {
  const input = { mode, event, stagingUrl, results: results(browser) };
  expect(() => assertResults(input)).not.toThrow();
  for (const name of matrix.requiredCore) {
    for (const result of ["skipped", "cancelled", "failure", undefined]) {
      expect(() =>
        assertResults({
          ...input,
          results: { ...input.results, [name]: { result } },
        }),
      ).toThrow(name);
    }
  }
  expect(() =>
    assertResults({ ...input, results: results("failure") }),
  ).toThrow();
});
it("rejects a staging revision or release result for a different commit", () => {
  const sha = "a".repeat(40);
  expect(() => assertRevision(sha, sha)).not.toThrow();
  expect(() => assertRevision(sha, "b".repeat(40))).toThrow();
  expect(() => assertRevision("", "")).toThrow();
});
it("keeps verification independent of manual deployment for both systems", () => {
  const policy = readFileSync(".github/workflows/quality-gates.yml", "utf8");
  expect(policy).toContain("pnpm security:dependencies");
  expect(policy).toContain("pnpm security:repo-hygiene");
  expect(policy).toContain("staging-browser.yml");
  const release = readFileSync(".github/workflows/prepare-release.yml", "utf8");
  expect(release).toContain("workflow_dispatch:");
  expect(release).toContain("options: [v1, v2]");
  expect(release).toContain("options: [staging, production, all]");
  expect(release).toContain("fail-fast: false");
  expect(release).not.toMatch(
    /needs:|github\.ref|^ +environment:|verified_sha|quality-gates|staging-browser|check-required-gates|verify-qualified-graph/im,
  );
  expect(release).toContain("scripts/release/cutover.mjs");
  expect(release).toContain("scripts/release/upload-worker-versions.mjs");
  expect(release).toContain("pnpm v2:db --env");
  expect(release).toContain("pnpm deploy:all --env");
});

import {
  completeBrowserMatrix,
  requireAttentionScenarios,
} from "../scripts/quality/staging-browser";

it("requires a complete release browser matrix with no skips", () => {
  const results = [375, 768, 1024, 1440].flatMap((width) =>
    Object.entries({
      "accessibility.spec.ts": 9,
      "authenticated-journeys.spec.ts": 3,
      "patient-attention.spec.ts": 5,
    }).flatMap(([file, count]) =>
      Array.from({ length: count }, (_, index) => ({
        title: `scenario-${index}`,
        project: `chromium-${width}`,
        file,
        passed: true,
      })),
    ),
  );
  expect(completeBrowserMatrix(results)).toBe(true);
  const first = results[0];
  if (!first) throw new Error("missing scenario");
  expect(completeBrowserMatrix([first, first, ...results.slice(2)])).toBe(
    false,
  );
  expect(
    completeBrowserMatrix([...results, { ...first, project: "other" }]),
  ).toBe(false);
  expect(completeBrowserMatrix(results.slice(0, -1))).toBe(false);
  expect(
    completeBrowserMatrix(
      results.map((r) => ({
        ...r,
        passed: r.file !== "patient-attention.spec.ts",
      })),
    ),
  ).toBe(false);
});

it("rejects missing, stale or shared attention fixtures without printing input", () => {
  const url = "https://polaris-app-staging.dpathsg.workers.dev";
  const sha = "a".repeat(40);
  const scenarios = Object.fromEntries(
    [375, 768, 1024, 1440].flatMap((width) =>
      ["patient", "supported", "managed", "arabic", "expiry"].map((name) => {
        const id = `${name}-${width}`;
        return [
          id,
          {
            password: "example",
            emails: {
              patient: "patient@example.test",
              caregiver: "caregiver@example.test",
              viewer: "viewer@example.test",
            },
            ids: { patient: id, proxy: `proxy-${id}` },
            conditionIds: {
              patient: `review-${id}`,
              proxy: `proxy-review-${id}`,
            },
            docs: { [id]: `doc-${id}` },
          },
        ] as const;
      }),
    ),
  );
  const fixture = () =>
    JSON.stringify({ revision: sha, synthetic: true, scenarios });
  expect(
    Object.keys(requireAttentionScenarios(fixture(), sha, url)),
  ).toHaveLength(20);
  for (const input of [undefined, "invalid", "{}"])
    expect(() => requireAttentionScenarios(input, sha, url)).toThrow(
      /isolated synthetic/,
    );
  expect(() =>
    requireAttentionScenarios(fixture(), "b".repeat(40), url),
  ).toThrow();
  expect(() =>
    requireAttentionScenarios(fixture(), sha, "https://other.test"),
  ).toThrow();
  const duplicate = scenarios["patient-375"];
  if (!duplicate) throw new Error("fixture missing");
  scenarios["supported-375"] = duplicate;
  expect(() => requireAttentionScenarios(fixture(), sha, url)).toThrow();
});
