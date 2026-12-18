// @vitest-environment node
import { execFileSync } from "node:child_process";
import {
  chmodSync,
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { expect, it, vi } from "vitest";
import {
  DEPLOYMENT_ORDER,
  resolveDeployConfigPath,
} from "../scripts/deploy-all-workers.mjs";
import {
  canonical,
  sha256,
  signManifest,
  verifyPreparedManifest,
} from "../scripts/release/manifest.mjs";
import {
  domainsMatch,
  uploadWorkerVersions,
} from "../scripts/release/upload-worker-versions.mjs";

const versionId = "01234567-abcd-abcd-abcd-000000000001";
const payload = canonical({
  runtimeMode: "case_refresh",
  gitSha: "a".repeat(40),
  contracts: { families: {} },
  workerVersions: { "wrangler.jsonc": versionId },
});

it("checks the prepared signature against canonical content before recording", () => {
  const manifest = signManifest(payload, "test-key");
  expect(() => verifyPreparedManifest(manifest, "test-key")).not.toThrow();
  expect(() =>
    verifyPreparedManifest({ ...manifest, workerVersions: {} }, "test-key"),
  ).toThrow("digest_mismatch");
  expect(() => verifyPreparedManifest(manifest, "rotated-key")).toThrow(
    "signature_mismatch",
  );
  expect(() =>
    verifyPreparedManifest({ ...manifest, signature: null }, "test-key"),
  ).toThrow("signature_mismatch");
  expect(() => verifyPreparedManifest(manifest, undefined)).toThrow(
    "signing_key_required",
  );
});

const deployment = (id: string) =>
  JSON.stringify({ versions: [{ version_id: id, percentage: 100 }] });

it.each(["production", "staging"])(
  "deploys triggers and verifies traffic on every %s target",
  (environment) => {
    const run = vi.fn((args: string[]) => {
      if (args[1] === "upload") return "Version ID: " + versionId;
      if (args[0] === "deployments") return deployment(versionId);
      return "";
    });
    const versions = uploadWorkerVersions(environment, true, run);
    expect(Object.keys(versions)).toEqual(DEPLOYMENT_ORDER);
    const calls = run.mock.calls.map(([args]) => args);
    const verification = calls.findIndex(
      ([command]) => command === "deployments",
    );
    expect(verification).toBe(DEPLOYMENT_ORDER.length * 3);
    for (const [index, source] of DEPLOYMENT_ORDER.entries()) {
      const target = ["--config", resolveDeployConfigPath(source)];
      if (environment === "staging") target.push("--env", "staging");
      expect(calls.slice(index * 3, index * 3 + 3)).toEqual([
        ["versions", "upload", ...target],
        ["versions", "deploy", versionId + "@100%", ...target, "--yes"],
        ["triggers", "deploy", ...target],
      ]);
      expect(calls[verification + index]).toEqual([
        "deployments",
        "status",
        "--json",
        ...target,
      ]);
    }
  },
);

it("omits only a verified production proxy route while publishing its other triggers", () => {
  const route = {
    pattern: "gemini.dpath.ai",
    custom_domain: true,
    zone_name: "dpath.ai",
  };
  const domain = {
    hostname: route.pattern,
    service: "proxy",
    environment: "production",
    zone_name: route.zone_name,
  };
  expect(domainsMatch([route], [domain], "proxy")).toBe(true);
  expect(
    domainsMatch([route], [{ ...domain, service: "other" }], "proxy"),
  ).toBe(false);
  expect(domainsMatch([route], [], "proxy")).toBe(false);
  let verified = 0;
  const run = vi.fn((args: string[]) => {
    if (args[0] === "triggers" && args[3]?.includes(".proxy-triggers-")) {
      expect(JSON.parse(readFileSync(args[3], "utf8"))).toMatchObject({
        name: "polaris-gemini-proxy",
        workers_dev: false,
        routes: [],
      });
      verified++;
    }
    return args[1] === "upload"
      ? "Version ID: " + versionId
      : deployment(versionId);
  });
  uploadWorkerVersions("production", true, run, true);
  expect(verified).toBe(1);
});

it("rejects a version displaced by another deploy before emitting the receipt", () => {
  const run = (args: string[]) => {
    if (args[1] === "upload") return "Version ID: " + versionId;
    if (args[0] === "deployments") return deployment("different");
    return "";
  };
  expect(() => uploadWorkerVersions("staging", true, run)).toThrow(
    "active_worker_version_mismatch",
  );
});

it("exports the original signed legacy baseline when a later release changes version", () => {
  const root = mkdtempSync(join(tmpdir(), "polaris-baseline-"));
  try {
    mkdirSync(join(root, "scripts/release"), { recursive: true });
    mkdirSync(join(root, ".scratch"));
    for (const path of [
      "scripts/deploy-all-workers.mjs",
      "scripts/release/v2-config.mjs",
      "scripts/release/manifest.mjs",
      "scripts/release/legacy-baseline.mjs",
      "scripts/release/record-legacy-baseline.mjs",
    ])
      copyFileSync(path, join(root, path));

    const config = JSON.stringify({ name: "polaris-app" });
    writeFileSync(join(root, "wrangler.jsonc"), config);
    const git = (args: string[]) =>
      execFileSync("git", args, { cwd: root, encoding: "utf8" });
    git(["init", "--quiet"]);
    git(["add", "wrangler.jsonc"]);
    git([
      "-c",
      "user.email=qa@example.test",
      "-c",
      "user.name=QA",
      "-c",
      "commit.gpgsign=false",
      "-c",
      "core.hooksPath=/dev/null",
      "commit",
      "--quiet",
      "-m",
      "fixture",
    ]);
    const firstSha = git(["rev-parse", "HEAD"]).trim();
    const state = new DatabaseSync(join(root, "d1.sqlite"));
    try {
      state.exec(`CREATE TABLE release_sets (id TEXT PRIMARY KEY, git_sha TEXT, lockfile_digest TEXT,
        migration_high_water_mark TEXT, manifest_digest TEXT, manifest_signature TEXT, runtime_mode TEXT, status TEXT,
        prepared_at INTEGER, created_at INTEGER, updated_at INTEGER);
      CREATE TABLE release_set_members (id TEXT PRIMARY KEY, release_set_id TEXT, worker_name TEXT, worker_version_id TEXT,
        wrangler_config_digest TEXT, status TEXT, verified_at INTEGER, created_at INTEGER, updated_at INTEGER,
        UNIQUE(release_set_id,worker_name));`);
    } finally {
      state.close();
    }

    const cli = join(root, "pnpm");
    writeFileSync(
      cli,
      `#!/usr/bin/env node
const { DatabaseSync } = require("node:sqlite");
const { readFileSync } = require("node:fs");
const db = new DatabaseSync("d1.sqlite");
const args = process.argv.slice(2);
if (args.slice(0,4).join(" ") !== "exec wrangler d1 execute") throw Error("unexpected command");
if (args.includes("--file")) db.exec(readFileSync(args[args.indexOf("--file")+1], "utf8"));
else console.log(JSON.stringify([{results: db.prepare(args[args.indexOf("--command")+1]).all()}]));
db.close();
`,
    );
    chmodSync(cli, 0o700);

    const record = (version: string, key: string) => {
      const manifest = signManifest(
        canonical({
          ...payload,
          gitSha: firstSha,
          migrationHighWaterMark: "0096",
          lockfileDigest: "sha256:lock",
          wranglerConfigs: { "wrangler.jsonc": sha256(config) },
          workerVersions: { "wrangler.jsonc": version },
        }),
        key,
      );
      writeFileSync(join(root, "source.json"), JSON.stringify(manifest));
      const id = execFileSync(
        process.execPath,
        [
          "scripts/release/record-legacy-baseline.mjs",
          "source.json",
          "staging",
          "baseline.json",
        ],
        {
          cwd: root,
          encoding: "utf8",
          env: {
            ...process.env,
            PATH: root + delimiter + process.env.PATH,
            RELEASE_MANIFEST_SIGNING_KEY: key,
          },
        },
      ).trim();
      return {
        id,
        manifest: JSON.parse(readFileSync(join(root, "baseline.json"), "utf8")),
      };
    };

    const first = record("original-version", "first-key");
    expect(first.id).toBe(
      "release-" + first.manifest.manifestDigest.slice(-32),
    );
    expect(first.manifest.workerVersions).toEqual({
      "wrangler.jsonc": "original-version",
    });
    const second = record("subsequent-version", "rotated-key");
    expect(second).toEqual(first);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
