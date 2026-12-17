import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { assertRevision } from "../quality/check-required-gates.mjs";
import {
  hasQualifiedGraph,
  inventory,
  repositoryMigrations,
} from "./cutover.mjs";
import {
  beginGraphDeployment,
  finishGraphDeployment,
} from "./graph-attestation.mjs";
import { canonical, verifyPreparedManifest } from "./manifest.mjs";

export function assertCurrentManifest(
  manifest,
  key,
  environment,
  head,
  db = inventory(environment),
) {
  verifyPreparedManifest(manifest, key);
  assertRevision(head, manifest.gitSha);
  assertRevision(head, manifest.browserVerifiedSha);
  if (
    manifest.schemaVersion !== 2 ||
    manifest.environment !== environment ||
    manifest.migrationHighWaterMark !==
      repositoryMigrations().at(-1).slice(0, -4) ||
    db.pending().length !== 0 ||
    JSON.stringify(canonical(manifest.workerVersions)) !==
      JSON.stringify(canonical(db.versions()))
  )
    throw new Error("release_manifest_graph_mismatch");
}

export function assertStagingQualified(head, db = inventory("staging")) {
  if (db.pending().length || !hasQualifiedGraph(db.query, db.versions(), head))
    throw new Error("release_staging_graph_unqualified");
}

// A main-app-only promotion is safe only onto its own qualified companion
// graph. Never accept a raw version ID or an old signed legacy baseline.
export function promoteQualifiedApp(manifest, key, environment, head, run) {
  const db = inventory(environment, run);
  const live = db.versions();
  const id = manifest.workerVersions["wrangler.jsonc"];
  const candidate = { ...live, "wrangler.jsonc": id };
  assertCurrentManifest(manifest, key, environment, head, {
    ...db,
    versions: () => candidate,
  });
  if (!hasQualifiedGraph(db.query, candidate, head))
    throw new Error("release_promotion_unqualified");
  const target = [
    "--config",
    "wrangler.jsonc",
    ...(environment === "staging" ? ["--env", "staging"] : []),
  ];
  run(["versions", "deploy", `${id}@100%`, ...target, "--yes"], true);
  if (
    JSON.stringify(canonical(db.versions())) !==
    JSON.stringify(canonical(candidate))
  )
    throw new Error("release_promotion_mismatch");
}

if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const head = execFileSync("git", ["rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
  assertRevision(head, process.env.GITHUB_SHA);
  if (process.argv.length === 3 && process.argv[2] === "staging")
    assertStagingQualified(head);
  else if (process.argv.length === 5 && process.argv[2] === "promote") {
    const { RELEASE_MANIFEST_SIGNING_KEY, ...env } = process.env;
    const environment = process.argv[3];
    const run = (args, write) =>
      execFileSync("pnpm", ["exec", "wrangler", ...args], {
        encoding: "utf8",
        env,
        stdio: ["ignore", write ? "inherit" : "pipe", "inherit"],
      });
    const db = inventory(environment, run);
    let generation;
    const guardedRun = (args, write) => {
      if (write) generation = beginGraphDeployment(db.query);
      return run(args, write);
    };
    promoteQualifiedApp(
      JSON.parse(readFileSync(process.argv[4], "utf8")),
      RELEASE_MANIFEST_SIGNING_KEY,
      environment,
      head,
      guardedRun,
    );
    // Promotion alone does not renew forward activation proof.
    if (generation) finishGraphDeployment(db.query, generation, db.versions());
  } else
    throw new Error(
      "Expected staging or promote <staging|production> <signed manifest>",
    );
}
