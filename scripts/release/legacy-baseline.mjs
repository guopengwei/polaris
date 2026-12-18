import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import { canonical, sha256 } from "./manifest.mjs";
import { v2Order } from "./v2-config.mjs";

// Preserve the ordering used by the original signed legacy payload.
export function legacyPayload(source) {
  return {
    schemaVersion: 1,
    runtimeMode: "legacy",
    gitSha: source.gitSha,
    lockfileDigest: source.lockfileDigest,
    migrationHighWaterMark: source.migrationHighWaterMark,
    wranglerConfigs: canonical(source.wranglerConfigs),
    workerVersions: canonical(source.workerVersions),
    contracts: { policyVersion: "legacy", families: {} },
  };
}

function configsAtCommit(sha) {
  const cwd = resolve(import.meta.dirname, "../..");
  if (!/^[a-f0-9]{40}$/u.test(sha)) throw new Error("invalid_release_commit");
  const paths = execFileSync("git", ["ls-tree", "--name-only", sha], {
    cwd,
    encoding: "utf8",
  })
    .split("\n")
    .filter(
      (path) =>
        !v2Order.includes(path) && /^wrangler(?:\..+)?\.jsonc$/u.test(path),
    );
  return Object.fromEntries(
    paths.map((path) => [
      path,
      sha256(execFileSync("git", ["show", `${sha}:${path}`], { cwd })),
    ]),
  );
}

export function storedLegacyManifest(rows) {
  const baseline = rows[0];
  if (!baseline) throw new Error("legacy_baseline_missing");
  const wranglerConfigs = configsAtCommit(baseline.gitSha);
  const pathByDigest = new Map(
    Object.entries(wranglerConfigs).map(([path, hash]) => [hash, path]),
  );
  const workerVersions = {};
  for (const row of rows) {
    const path = pathByDigest.get(row.configDigest);
    if (row.releaseId !== baseline.releaseId || !path || path in workerVersions)
      throw new Error("legacy_baseline_members_invalid");
    workerVersions[path] = row.versionId;
  }
  const payload = legacyPayload({
    ...baseline,
    wranglerConfigs,
    workerVersions,
  });
  const manifestDigest = sha256(JSON.stringify(payload));
  if (
    manifestDigest !== baseline.manifestDigest ||
    baseline.releaseId !== `release-${manifestDigest.slice(-32)}` ||
    !baseline.signature
  )
    throw new Error("legacy_baseline_digest_mismatch");
  return { ...payload, manifestDigest, signature: baseline.signature };
}
