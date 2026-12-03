#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  DEPLOYMENT_ORDER,
  prepareAppBuildConfig,
  resolveDeployConfigPath,
} from "../deploy-all-workers.mjs";

const projectRoot = resolve(import.meta.dirname, "../..");

function wrangler(args, capture) {
  return execFileSync("pnpm", ["exec", "wrangler", ...args], {
    cwd: projectRoot,
    encoding: "utf8",
    stdio: ["ignore", capture ? "pipe" : "inherit", "inherit"],
  });
}

export function uploadWorkerVersions(environment, deploy, run = wrangler) {
  const targetArgs = (source) => {
    const args = ["--config", resolveDeployConfigPath(source)];
    if (environment !== "production") args.push("--env", environment);
    return args;
  };
  const versions = {};
  for (const source of DEPLOYMENT_ORDER) {
    const args = targetArgs(source);
    const output = run(["versions", "upload", ...args], true);
    const id = output.match(
      /(?:Version ID|Worker Version)\s*[:=]\s*([0-9a-f-]{36})/iu,
    )?.[1];
    if (!id) throw new Error(`worker_version_id_missing:${source}`);
    versions[source] = id;
    if (deploy) {
      run(["versions", "deploy", `${id}@100%`, ...args, "--yes"], false);
      run(["triggers", "deploy", ...args], false);
    }
  }

  if (deploy) {
    for (const [source, expected] of Object.entries(versions)) {
      const deployment = JSON.parse(
        run(["deployments", "status", "--json", ...targetArgs(source)], true),
      );
      const active = deployment.versions;
      if (
        active?.length !== 1 ||
        active[0].version_id !== expected ||
        active[0].percentage !== 100
      )
        throw new Error(`active_worker_version_mismatch:${source}`);
    }
  }
  return versions;
}

if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const environment = process.argv[2] ?? "staging";
  const outputArgument = process.argv[3]?.startsWith("--")
    ? undefined
    : process.argv[3];
  const outputPath = resolve(
    projectRoot,
    outputArgument ?? ".scratch/worker-versions.json",
  );
  prepareAppBuildConfig(environment === "production" ? undefined : environment);
  const versions = uploadWorkerVersions(
    environment,
    process.argv.includes("--deploy"),
  );
  mkdirSync(dirname(outputPath), { recursive: true });
  writeFileSync(outputPath, `${JSON.stringify(versions, null, 2)}\n`);
}
