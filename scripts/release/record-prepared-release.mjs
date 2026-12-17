#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import {
  appendFileSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";
import { parseJsonc } from "../deploy-all-workers.mjs";

import { inventory } from "./cutover.mjs";
import {
  attestPreparedGraph,
  getGraphAttestation,
  graphDigest,
} from "./graph-attestation.mjs";
import { assertCurrentManifest } from "./verify-qualified-graph.mjs";

const projectRoot = resolve(import.meta.dirname, "../..");
const manifestPath = resolve(
  projectRoot,
  process.argv[2] ?? ".scratch/release-manifest.json",
);
const environment = process.argv[3] ?? "staging";
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const db = inventory(environment);
const observed = getGraphAttestation(db.query);
if (
  observed?.deploying !== 0 ||
  observed.graphDigest !== graphDigest(manifest.workerVersions)
)
  throw new Error("release_graph_deployment_unverified");
const head = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: projectRoot,
  encoding: "utf8",
}).trim();
assertCurrentManifest(
  manifest,
  process.env.RELEASE_MANIFEST_SIGNING_KEY,
  environment,
  head,
  db,
);

function quote(value) {
  if (value === null || value === undefined) return "NULL";
  return `'${String(value).replaceAll("'", "''")}'`;
}

const releaseSetId = `release-${manifest.manifestDigest.slice(-32)}`;
const now = Math.floor(Date.now() / 1000);
const statements = [
  `INSERT INTO release_sets
   (id, git_sha, lockfile_digest, migration_high_water_mark,
    manifest_digest, manifest_signature, runtime_mode, status,
    prepared_at, created_at, updated_at)
   VALUES (${quote(releaseSetId)}, ${quote(manifest.gitSha)},
    ${quote(manifest.lockfileDigest)}, ${quote(manifest.migrationHighWaterMark)},
    ${quote(manifest.manifestDigest)}, ${quote(manifest.signature)},
    ${quote(manifest.runtimeMode ?? "case_refresh")},
    'prepared', ${now}, ${now}, ${now})
   ON CONFLICT(manifest_digest) DO NOTHING;`,
];

for (const [configPath, workerVersionId] of Object.entries(
  manifest.workerVersions,
)) {
  const config = parseJsonc(
    readFileSync(resolve(projectRoot, configPath), "utf8"),
  );
  const configDigest = manifest.wranglerConfigs[configPath];
  statements.push(
    `INSERT INTO release_set_members
     (id, release_set_id, worker_name, worker_version_id,
      wrangler_config_digest, status, verified_at, created_at, updated_at)
     VALUES (${quote(`${releaseSetId}:${config.name}`)}, ${quote(releaseSetId)},
      ${quote(config.name)}, ${quote(workerVersionId)}, ${quote(configDigest)},
      'verified', ${now}, ${now}, ${now})
     ON CONFLICT(release_set_id, worker_name) DO NOTHING;`,
  );
}

for (const [family, contract] of Object.entries(manifest.contracts.families)) {
  statements.push(
    `INSERT INTO release_contracts
     (id, release_set_id, report_family, model, prompt_version,
      schema_version, policy_version, requires_pdf, created_at)
     VALUES (${quote(`${releaseSetId}:${family}`)}, ${quote(releaseSetId)},
      ${quote(family)}, ${quote(contract.model)}, ${Number(contract.promptVersion)},
      ${Number(contract.schemaVersion)}, ${quote(manifest.contracts.policyVersion)},
      ${contract.requiresPdf ? 1 : 0}, ${now})
     ON CONFLICT(release_set_id, report_family) DO NOTHING;`,
  );
}

const sqlPath = resolve(projectRoot, ".scratch/record-prepared-release.sql");
writeFileSync(sqlPath, `${statements.join("\n")}\n`);
try {
  const args = [
    "exec",
    "wrangler",
    "d1",
    "execute",
    "DB",
    "--remote",
    "--config",
    "wrangler.jsonc",
    "--file",
    sqlPath,
    "--yes",
  ];
  if (environment !== "production") args.push("--env", environment);
  execFileSync("pnpm", args, { cwd: projectRoot, stdio: "inherit" });
} finally {
  unlinkSync(sqlPath);
}
assertCurrentManifest(
  manifest,
  process.env.RELEASE_MANIFEST_SIGNING_KEY,
  environment,
  head,
  db,
);
attestPreparedGraph(db.query, observed.generation, manifest, releaseSetId);
if (process.env.GITHUB_OUTPUT) {
  appendFileSync(process.env.GITHUB_OUTPUT, `release_id=${releaseSetId}\n`);
}
process.stdout.write(`${releaseSetId}\n`);
