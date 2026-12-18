#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";

import { findWranglerConfigs, releaseTarget } from "../deploy-all-workers.mjs";
import { assertRevision } from "../quality/check-required-gates.mjs";
import { graphDigest } from "./graph-attestation.mjs";
import { canonical, sha256, signManifest } from "./manifest.mjs";
import { fixtureInputs } from "./v2-attestation.mjs";

const projectRoot = resolve(import.meta.dirname, "../..");

function digestFile(path) {
  return sha256(readFileSync(resolve(projectRoot, path)));
}

function parseArgs(argv) {
  const options = {
    output: ".scratch/release-manifest.json",
    versions: null,
    environment: null,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--output") options.output = argv[++index];
    else if (arg === "--environment") options.environment = argv[++index];
    else if (arg === "--versions") options.versions = argv[++index];
    else throw new Error(`unknown_argument:${arg}`);
  }
  return options;
}

const options = parseArgs(process.argv.slice(2));
const target = releaseTarget();
const configs = findWranglerConfigs(target.id).sort();
const migrations = readdirSync(resolve(projectRoot, target.migrations))
  .filter((file) => /^\d{4}_.+\.sql$/u.test(file))
  .sort();
const versions = options.versions
  ? JSON.parse(readFileSync(resolve(projectRoot, options.versions), "utf8"))
  : {};
if (options.versions) graphDigest(versions, target.id);
const contracts = JSON.parse(
  readFileSync(
    resolve(
      projectRoot,
      target.id === "v1"
        ? "config/release-contracts.json"
        : "config/v2/release-contracts.json",
    ),
    "utf8",
  ),
);
const gitSha = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: projectRoot,
  encoding: "utf8",
}).trim();
if (!["staging", "production"].includes(options.environment))
  throw new Error("release_environment_required");
const browserVerifiedSha = process.env.BROWSER_VERIFIED_SHA || undefined;
if (browserVerifiedSha) assertRevision(gitSha, browserVerifiedSha);
const payload = canonical({
  schemaVersion: 2,
  runtimeMode: target.id === "v1" ? "case_refresh" : "care_space_fixture",
  gitSha,
  environment: options.environment,
  ...(browserVerifiedSha && { browserVerifiedSha }),
  ...(target.id === "v2"
    ? fixtureInputs()
    : {
        lockfileDigest: digestFile("pnpm-lock.yaml"),
        migrationHighWaterMark: basename(
          migrations.at(-1) ?? "none.sql",
          ".sql",
        ),
        wranglerConfigs: Object.fromEntries(
          configs.map((file) => [file, digestFile(file)]),
        ),
        contracts,
      }),
  workerVersions: versions,
});
const manifest = signManifest(
  payload,
  process.env.RELEASE_MANIFEST_SIGNING_KEY,
);
const output = resolve(projectRoot, options.output);
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, `${JSON.stringify(manifest, null, 2)}\n`);
process.stdout.write(`${output}\n`);
