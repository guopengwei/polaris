#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import {
  DEPLOYMENT_ORDER,
  prepareAppBuildConfig,
} from "../deploy-all-workers.mjs";

const projectRoot = resolve(import.meta.dirname, "../..");
const environment = process.argv[2] ?? "staging";
const outputArgument = process.argv[3]?.startsWith("--")
  ? undefined
  : process.argv[3];
const outputPath = resolve(
  projectRoot,
  outputArgument ?? ".scratch/worker-versions.json",
);
const deploy = process.argv.includes("--deploy");
const versions = {};

prepareAppBuildConfig(environment === "production" ? undefined : environment);

for (const sourceConfig of DEPLOYMENT_ORDER) {
  const config =
    sourceConfig === "wrangler.jsonc"
      ? "build/server/wrangler.json"
      : sourceConfig;
  const args = ["exec", "wrangler", "versions", "upload", "--config", config];
  if (environment !== "production") args.push("--env", environment);
  const output = execFileSync("pnpm", args, {
    cwd: projectRoot,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "inherit"],
  });
  const matches = output.match(
    /(?:Version ID|Worker Version)\s*[:=]\s*([0-9a-f-]{36})/iu,
  );
  if (!matches?.[1])
    throw new Error(`worker_version_id_missing:${sourceConfig}`);
  versions[sourceConfig] = matches[1];
  if (deploy) {
    const deployArgs = [
      "exec",
      "wrangler",
      "versions",
      "deploy",
      `${matches[1]}@100%`,
      "--config",
      config,
      "--yes",
    ];
    if (environment !== "production") deployArgs.push("--env", environment);
    execFileSync("pnpm", deployArgs, {
      cwd: projectRoot,
      stdio: "inherit",
    });
    // Register the served Workflow class before the app uploads its binding.
    // Wrangler manages Workflow registrations with its trigger deployments.
    if (sourceConfig === "wrangler.doc.jsonc") {
      const args = [
        "exec",
        "wrangler",
        "triggers",
        "deploy",
        "--config",
        config,
      ];
      if (environment !== "production") args.push("--env", environment);
      execFileSync("pnpm", args, { cwd: projectRoot, stdio: "inherit" });
    }
  }
}

mkdirSync(dirname(outputPath), { recursive: true });
writeFileSync(outputPath, `${JSON.stringify(versions, null, 2)}\n`);
