#!/usr/bin/env node

import { spawn } from "node:child_process";
import { readFileSync, unlinkSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  loadDeploymentManifest,
  writeEnvironmentConfig,
} from "../deploy/environment-config.mjs";
import {
  parseJsonc,
  parsePendingMigrationNames,
} from "../deploy-all-workers.mjs";

const projectRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

function parseArgs(argv) {
  const options = {
    apply: false,
    env: "production",
    resourceManifest: "config/deployment-resources.json",
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--apply") {
      options.apply = true;
    } else if (arg === "--env") {
      const value = argv[index + 1]?.trim();
      if (!value) throw new Error("--env requires a value");
      options.env = value;
      index += 1;
    } else if (arg.startsWith("--env=")) {
      const value = arg.slice("--env=".length).trim();
      if (!value) throw new Error("--env requires a value");
      options.env = value;
    } else if (arg === "--resource-manifest") {
      const value = argv[index + 1]?.trim();
      if (!value) {
        throw new Error("--resource-manifest requires a file path");
      }
      options.resourceManifest = value;
      index += 1;
    } else if (arg.startsWith("--resource-manifest=")) {
      const value = arg.slice("--resource-manifest=".length).trim();
      if (!value) {
        throw new Error("--resource-manifest requires a file path");
      }
      options.resourceManifest = value;
    } else {
      throw new Error(`Unknown argument "${arg}"`);
    }
  }
  return options;
}

function runWrangler(args) {
  return new Promise((resolve, reject) => {
    const child = spawn("pnpm", ["exec", "wrangler", ...args], {
      cwd: projectRoot,
      env: {
        ...process.env,
        WRANGLER_LOG_PATH: ".wrangler/logs",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    for (const stream of [child.stdout, child.stderr]) {
      stream.on("data", (chunk) => {
        const text = String(chunk);
        output += text;
        process.stdout.write(text);
      });
    }
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve(output);
      else reject(new Error(`Wrangler exited with code ${code}`));
    });
  });
}

function prepareConfig(options) {
  const sourcePath = "wrangler.jsonc";
  if (options.env === "production") {
    return { configPath: sourcePath, generated: false };
  }
  const manifest = loadDeploymentManifest(
    join(projectRoot, options.resourceManifest),
    options.env,
  );
  const config = parseJsonc(
    readFileSync(join(projectRoot, sourcePath), "utf8"),
  );
  const configPath = writeEnvironmentConfig({
    config,
    configKey: sourcePath,
    environmentName: options.env,
    manifestEnvironment: manifest,
    sourcePath,
  });
  return { configPath, generated: true };
}

async function listPending(configPath) {
  const output = await runWrangler([
    "d1",
    "migrations",
    "list",
    "DB",
    "--remote",
    "--config",
    configPath,
  ]);
  return parsePendingMigrationNames(output);
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const prepared = prepareConfig(options);
  try {
    const pending = await listPending(prepared.configPath);
    if (!options.apply) {
      if (pending.length > 0) {
        console.error(`\n${pending.length} migration(s) remain unapplied.`);
        process.exitCode = 1;
      } else {
        console.log("\nRemote D1 is current.");
      }
      return;
    }
    if (pending.length === 0) {
      console.log("\nRemote D1 is already current; nothing to apply.");
      return;
    }

    console.log(
      `\nApplying ${pending.length} migration(s) to ${options.env}: ${pending.join(", ")}`,
    );
    await runWrangler([
      "d1",
      "migrations",
      "apply",
      "DB",
      "--remote",
      "--config",
      prepared.configPath,
    ]);
    const remaining = await listPending(prepared.configPath);
    if (remaining.length > 0) {
      throw new Error(
        `Migration verification failed; still pending: ${remaining.join(", ")}`,
      );
    }
    console.log("\nRemote D1 migrations applied and verified.");
  } finally {
    if (prepared.generated) {
      try {
        unlinkSync(join(projectRoot, prepared.configPath));
      } catch (error) {
        if (!error || typeof error !== "object" || error.code !== "ENOENT") {
          console.warn(
            `Unable to remove generated config ${prepared.configPath}: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }
    }
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
