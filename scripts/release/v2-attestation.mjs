import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import { v2Journal } from "../db/v2-migrations.mjs";
import { findWranglerConfigs } from "../deploy-all-workers.mjs";
import { assertRevision } from "../quality/check-required-gates.mjs";
import { graphDigest } from "./graph-attestation.mjs";
import { sha256, verifySignedPayload } from "./manifest.mjs";

const read = (path) =>
  readFileSync(resolve(import.meta.dirname, "../..", path));
const digest = (path) => sha256(read(path));
export function fixtureInputs() {
  const files = v2Journal();
  const contracts = JSON.parse(read("config/v2/release-contracts.json"));
  if (
    contracts.policyVersion !== "care-space-fixture-v1" ||
    !isDeepStrictEqual(contracts.families, {})
  )
    throw new Error("Unapproved clinical activation");
  return {
    lockfileDigest: digest("pnpm-lock.yaml"),
    environmentDigest: digest("config/v2/env.manifest.json"),
    migrationDigest: sha256(
      JSON.stringify(files.map((name) => [name, digest("drizzle/v2/" + name)])),
    ),
    migrationHighWaterMark: files.at(-1).slice(0, -4),
    wranglerConfigs: Object.fromEntries(
      findWranglerConfigs("v2").map((name) => [name, digest(name)]),
    ),
    contracts,
  };
}

// This verifies artifact provenance only, never permission to admit patients.
export function verifyFixtureManifest(
  manifest,
  key,
  environment,
  head,
  observedVersions,
) {
  verifySignedPayload(manifest, key);
  assertRevision(head, manifest.gitSha);
  if (manifest.browserVerifiedSha !== undefined)
    assertRevision(head, manifest.browserVerifiedSha);
  if (
    !["staging", "production"].includes(environment) ||
    manifest.schemaVersion !== 2 ||
    manifest.environment !== environment ||
    manifest.runtimeMode !== "care_space_fixture" ||
    graphDigest(manifest.workerVersions, "v2") !==
      graphDigest(observedVersions, "v2") ||
    Object.entries(fixtureInputs()).some(
      ([k, v]) => !isDeepStrictEqual(manifest[k], v),
    )
  )
    throw new Error("v2 fixture inventory mismatch");
}
export function recoveryFor({ writes, unresolved }) {
  return writes === 0 && unresolved === 0
    ? "restore-entry"
    : "preserve-and-reconcile";
}
