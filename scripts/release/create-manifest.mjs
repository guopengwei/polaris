#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { createHash, createHmac } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";

const projectRoot = resolve(import.meta.dirname, "../..");

function digest(value) {
  return createHash("sha256").update(value).digest("hex");
}

function digestFile(path) {
  return `sha256:${digest(readFileSync(resolve(projectRoot, path)))}`;
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, entry]) => [key, stable(entry)]),
  );
}

function parseArgs(argv) {
  const options = { output: ".scratch/release-manifest.json", versions: null };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--output") options.output = argv[++index];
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
const payload = stable({
  schemaVersion: 1,
  runtimeMode: "case_refresh",
  gitSha: execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: projectRoot,
    encoding: "utf8",
  }).trim(),
  lockfileDigest: digestFile("pnpm-lock.yaml"),
  migrationHighWaterMark: basename(migrations.at(-1) ?? "none.sql", ".sql"),
  wranglerConfigs: Object.fromEntries(
    configs.map((file) => [file, digestFile(file)]),
  ),
  workerVersions: versions,
  contracts,
});
const canonicalPayload = JSON.stringify(payload);
const manifestDigest = `sha256:${digest(canonicalPayload)}`;
const signingKey = process.env.RELEASE_MANIFEST_SIGNING_KEY;
const manifest = {
  ...payload,
  manifestDigest,
  signature: signingKey
    ? `hmac-sha256:${createHmac("sha256", signingKey).update(manifestDigest).digest("hex")}`
    : null,
};
const output = resolve(projectRoot, options.output);
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, `${JSON.stringify(manifest, null, 2)}\n`);
process.stdout.write(`${output}\n`);
