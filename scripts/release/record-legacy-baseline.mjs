#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { parseJsonc } from "../deploy-all-workers.mjs";

import { legacyPayload, storedLegacyManifest } from "./legacy-baseline.mjs";
import { signManifest, verifyPreparedManifest } from "./manifest.mjs";

const projectRoot = resolve(import.meta.dirname, "../..");
const sourceManifestPath = resolve(
  projectRoot,
  process.argv[2] ?? ".scratch/release-manifest.json",
);
const environment = process.argv[3] ?? "staging";
const outputPath = resolve(
  projectRoot,
  process.argv[4] ?? `.scratch/release-manifest-legacy-${environment}.json`,
);
const signingKey = process.env.RELEASE_MANIFEST_SIGNING_KEY;
if (!signingKey) throw new Error("release_manifest_signing_key_required");

const source = JSON.parse(readFileSync(sourceManifestPath, "utf8"));
verifyPreparedManifest(source, signingKey);
const manifest = signManifest(legacyPayload(source), signingKey);
const { manifestDigest } = manifest;

function quote(value) {
  return `'${String(value).replaceAll("'", "''")}'`;
}

const releaseSetId = `release-${manifestDigest.slice(-32)}`;
const now = Math.floor(Date.now() / 1000);
const statements = [
  `INSERT INTO release_sets
   (id, git_sha, lockfile_digest, migration_high_water_mark,
    manifest_digest, manifest_signature, runtime_mode, status,
    prepared_at, created_at, updated_at)
   SELECT ${quote(releaseSetId)}, ${quote(manifest.gitSha)},
    ${quote(manifest.lockfileDigest)}, ${quote(manifest.migrationHighWaterMark)},
    ${quote(manifest.manifestDigest)}, ${quote(manifest.signature)},
    'legacy', 'active', ${now}, ${now}, ${now}
   WHERE NOT EXISTS (
     SELECT 1 FROM release_sets WHERE runtime_mode = 'legacy'
   );`,
];

for (const [configPath, workerVersionId] of Object.entries(
  manifest.workerVersions,
)) {
  const config = parseJsonc(
    readFileSync(resolve(projectRoot, configPath), "utf8"),
  );
  statements.push(
    `INSERT INTO release_set_members
     (id, release_set_id, worker_name, worker_version_id,
      wrangler_config_digest, status, verified_at, created_at, updated_at)
     SELECT ${quote(`${releaseSetId}:${config.name}`)}, ${quote(releaseSetId)},
      ${quote(config.name)}, ${quote(workerVersionId)},
      ${quote(manifest.wranglerConfigs[configPath])},
      'verified', ${now}, ${now}, ${now}
     WHERE EXISTS (SELECT 1 FROM release_sets WHERE id = ${quote(releaseSetId)})
     ON CONFLICT(release_set_id, worker_name) DO NOTHING;`,
  );
}

const sqlPath = resolve(projectRoot, ".scratch/record-legacy-baseline.sql");
const args = [
  "exec",
  "wrangler",
  "d1",
  "execute",
  "DB",
  "--remote",
  "--config",
  "wrangler.jsonc",
];
if (environment !== "production") args.push("--env", environment);
writeFileSync(sqlPath, `${statements.join("\n")}\n`);
try {
  execFileSync("pnpm", [...args, "--file", sqlPath, "--yes"], {
    cwd: projectRoot,
    stdio: "inherit",
  });
} finally {
  unlinkSync(sqlPath);
}
const query = `SELECT s.id AS releaseId, s.git_sha AS gitSha,
  s.lockfile_digest AS lockfileDigest, s.migration_high_water_mark AS migrationHighWaterMark,
  s.manifest_digest AS manifestDigest, s.manifest_signature AS signature,
  m.wrangler_config_digest AS configDigest, m.worker_version_id AS versionId
  FROM release_sets s LEFT JOIN release_set_members m ON m.release_set_id=s.id
  WHERE s.runtime_mode='legacy'`;
const [result] = JSON.parse(
  execFileSync("pnpm", [...args, "--command", query, "--json"], {
    cwd: projectRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  }),
);
const stored = storedLegacyManifest(result.results);
writeFileSync(outputPath, `${JSON.stringify(stored, null, 2)}\n`);
process.stdout.write(`release-${stored.manifestDigest.slice(-32)}\n`);
