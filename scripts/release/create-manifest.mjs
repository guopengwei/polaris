#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";

import { assertRevision } from "../quality/check-required-gates.mjs";
import { canonical, sha256, signManifest } from "./manifest.mjs";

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
const configs = readdirSync(projectRoot)
  .filter((file) => /^wrangler(?:\..+)?\.jsonc$/u.test(file))
  .sort();
const migrations = readdirSync(resolve(projectRoot, "drizzle"))
  .filter((file) => /^\d{4}_.+\.sql$/u.test(file))
  .sort();
const versions = options.versions
  ? JSON.parse(readFileSync(resolve(projectRoot, options.versions), "utf8"))
  : {};
const contracts = JSON.parse(
  readFileSync(resolve(projectRoot, "config/release-contracts.json"), "utf8"),
);
const gitSha = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: projectRoot,
  encoding: "utf8",
}).trim();
if (!["staging", "production"].includes(options.environment))
  throw new Error("release_environment_required");
assertRevision(gitSha, process.env.BROWSER_VERIFIED_SHA);
const payload = canonical({
  schemaVersion: 2,
  runtimeMode: "case_refresh",
  gitSha,
  environment: options.environment,
  browserVerifiedSha: process.env.BROWSER_VERIFIED_SHA,
  lockfileDigest: digestFile("pnpm-lock.yaml"),
  migrationHighWaterMark: basename(migrations.at(-1) ?? "none.sql", ".sql"),
  wranglerConfigs: Object.fromEntries(
    configs.map((file) => [file, digestFile(file)]),
  ),
  workerVersions: versions,
  contracts,
});
const manifest = signManifest(
  payload,
  process.env.RELEASE_MANIFEST_SIGNING_KEY,
);
const output = resolve(projectRoot, options.output);
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, `${JSON.stringify(manifest, null, 2)}\n`);
process.stdout.write(`${output}\n`);
