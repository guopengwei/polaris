// @vitest-environment node

import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import matrix from "../config/quality-gates.json";
import {
  assertRelease,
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
  ["release-core", "workflow_dispatch", "https://staging.test", "skipped"],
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
it("permits only the verified main ref to release", () => {
  const sha = "a".repeat(40);
  expect(() => assertRelease("refs/heads/main", sha, sha)).not.toThrow();
  for (const ref of ["refs/heads/feature", "refs/tags/main", ""]) {
    expect(() => assertRelease(ref, sha, sha)).toThrow();
  }
  expect(() => assertRelease("refs/heads/main", sha, "b".repeat(40))).toThrow();
});
it("runs both security jobs independently of a failed build and checks the same SHA before remote writes", () => {
  const policy = readFileSync(".github/workflows/quality-gates.yml", "utf8");
  for (const name of ["dependencies", "hygiene"]) {
    const section = policy
      .split("\n  " + name + ":\n")[1]
      ?.split(/\n {2}[\w-]+:\n/u)[0];
    expect(section).not.toContain("needs:");
    expect(section).toContain("pnpm security:");
  }
  const release = readFileSync(".github/workflows/prepare-release.yml", "utf8");
  expect(release).toMatch(
    /^concurrency:\n {2}group: polaris-release\n {2}cancel-in-progress: false$/mu,
  );
  expect(release.match(/github\.ref == 'refs\/heads\/main'/gu)).toHaveLength(3);
  expect(policy).toContain("github.event_name == 'workflow_dispatch'");
  expect(release).toContain("needs: [quality, staging, browser]");
  const prepare = release.split("\n  prepare:\n")[1];
  expect(prepare).toContain("needs.browser.result == 'success' &&");
  expect(prepare).toContain(
    "needs.browser.outputs.verified_sha == github.sha &&",
  );
  expect(prepare).toContain("verify-qualified-graph.mjs");
  expect(release.indexOf("  browser:")).toBeLessThan(
    release.indexOf("Record prepared staging"),
  );
  expect(release).toContain("needs: qualify_staging");
  const staging = release
    .split("\n  staging:\n")[1]
    ?.split("\n  browser:\n")[0];
  expect(staging).toContain("pnpm db:apply:staging");
  expect(release).not.toContain("CUTOVER_");
  expect(prepare).toContain("pnpm db:apply-prod");
  const browser = readFileSync(".github/workflows/staging-browser.yml", "utf8");
  expect(browser).toContain(
    "inputs.require_attention && !inputs.rehearse_future_activation",
  );
  expect(browser).toContain(
    "PLAYWRIGHT_ATTENTION_FIXTURE_JSON:\n        required: false",
  );
  const fixtureBinding =
    "PLAYWRIGHT_ATTENTION_FIXTURE_JSON: ${{ secrets.PLAYWRIGHT_ATTENTION_FIXTURE_JSON }}";
  expect(
    release.split("\n  browser:\n")[1]?.split("\n  qualify_staging:")[0],
  ).toContain(fixtureBinding);
  expect(browser).toContain(fixtureBinding);
  expect(browser.indexOf("pnpm test:e2e")).toBeLessThan(
    browser.indexOf("- id: qualification"),
  );
  expect(release.indexOf("check-required-gates.mjs release")).toBeLessThan(
    release.indexOf("ensure-case-refresh-queues"),
  );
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

it("deploys production independently without creating a clinical release manifest", () => {
  const release = readFileSync(".github/workflows/prepare-release.yml", "utf8");
  const direct = release.split("\n  deploy_production:\n")[1];
  expect(direct).toContain("needs: quality");
  expect(direct).toContain("inputs.target == 'production'");
  expect(direct).toContain("cutover.mjs production-direct");
  expect(direct).toContain("time-travel info");
  expect(direct?.indexOf("time-travel info")).toBeLessThan(
    direct?.indexOf("cutover.mjs production-direct") ?? -1,
  );
  expect(direct).toContain("upload-worker-versions.mjs production");
  expect(direct).not.toMatch(
    /CUTOVER_|browser|qualified-graph|create-manifest|record-prepared/,
  );
});
