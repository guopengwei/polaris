#!/usr/bin/env node

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  loadManifest,
  placeholder,
  projectRoot,
  readValues,
  workerCoverage,
} from "./manifest.mjs";

const devVarsPath = join(projectRoot, ".dev.vars");

function parseArgs(argv) {
  const options = {
    env: undefined,
    dryRun: false,
    secretNames: [],
    targetNames: [],
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--") {
    } else if (arg === "--env" || arg === "-e") {
      if (!argv[index + 1] || argv[index + 1].startsWith("-"))
        throw new Error("--env requires an environment name.");
      options.env = argv[index + 1];
      index += 1;
    } else if (arg === "--target") {
      const name = argv[++index];
      if (!name || name.startsWith("-"))
        throw new Error("--target requires a Wrangler configuration.");
      options.targetNames.push(name);
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--secret") {
      const secretName = argv[index + 1];
      if (!secretName || secretName.startsWith("--")) {
        throw new Error("--secret requires a secret name.");
      }
      options.secretNames.push(secretName);
      index += 1;
    } else {
      throw new Error(`Unknown argument "${arg}"`);
    }
  }

  return options;
}

async function loadDevVars() {
  if (!existsSync(devVarsPath)) {
    throw new Error(
      ".dev.vars not found. Run `cp .dev.vars.example .dev.vars` and fill secret values first.",
    );
  }
  const raw = await readFile(devVarsPath, "utf8");
  return readValues(raw);
}

/**
 * Sleep for a given number of milliseconds
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 */
async function retryWithBackoff(fn, options = {}) {
  const {
    maxRetries = 3,
    initialDelay = 1000,
    maxDelay = 10000,
    backoffFactor = 2,
    onRetry = () => {},
  } = options;

  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (attempt < maxRetries) {
        const delay = Math.min(
          initialDelay * backoffFactor ** attempt,
          maxDelay,
        );
        onRetry(error, attempt + 1, delay);
        await sleep(delay);
      }
    }
  }

  throw lastError;
}

function buildCommandArgs(secretName, envName, configPath) {
  const args = ["exec", "wrangler"];
  if (configPath) {
    args.push("--config", configPath);
  }
  args.push("secret", "put", secretName);
  if (envName) {
    args.push("--env", envName);
  }
  return args;
}

async function pushSecret(secretName, value, envName, configPath, dryRun) {
  const args = buildCommandArgs(secretName, envName, configPath);
  if (dryRun) {
    console.log(
      `ℹ️  [dry-run] pnpm ${args.join(
        " ",
      )} <<< [REDACTED] (config: ${configPath})`,
    );
    return;
  }

  console.log(
    `➡️  Setting secret ${secretName} (config: ${configPath}${
      envName ? `, env: ${envName}` : ""
    })`,
  );

  await retryWithBackoff(
    () => {
      return new Promise((resolve, reject) => {
        const child = spawn("pnpm", args, {
          cwd: projectRoot,
          stdio: ["pipe", "inherit", "inherit"],
        });

        child.once("error", reject);
        child.once("exit", (code) => {
          if (code === 0) {
            resolve();
          } else {
            reject(new Error(`wrangler exited with code ${code}`));
          }
        });
        child.stdin.write(value);
        child.stdin.write("\n");
        child.stdin.end();
      });
    },
    {
      maxRetries: 3,
      initialDelay: 2000,
      maxDelay: 10000,
      backoffFactor: 2,
      onRetry: (error, attempt, delay) => {
        console.log(
          `   ⚠️  Retry ${attempt}/3 after ${delay}ms (${error.message})`,
        );
      },
    },
  );
}

/** @param {{env?: string, dryRun: boolean, secretNames: string[], targetNames?: string[]}} options */
export async function distributeSecrets(
  manifest,
  devVars,
  options,
  run = pushSecret,
) {
  const { env, dryRun, secretNames, targetNames = [] } = options;
  const allTargets = workerCoverage(manifest);
  const selectedTargets = new Set(targetNames);
  for (const target of selectedTargets) {
    if (!manifest.targets.includes(target))
      throw new Error(`Unknown secret target: ${target}`);
  }
  const targets = allTargets.filter(
    ({ target }) => !selectedTargets.size || selectedTargets.has(target),
  );
  const secrets = manifest.secrets;
  const selectedSecretNames = new Set(secretNames);
  const selectedSecrets =
    selectedSecretNames.size > 0
      ? secrets.filter((entry) => selectedSecretNames.has(entry.name))
      : secrets;
  const manifestSecretNames = new Set(secrets.map((entry) => entry.name));
  const unknownSecrets = secretNames.filter(
    (name) => !manifestSecretNames.has(name),
  );
  if (unknownSecrets.length > 0) {
    throw new Error(`Unknown secrets requested: ${unknownSecrets.join(", ")}.`);
  }

  for (const entry of selectedSecrets) {
    const value = devVars.get(entry.name);
    if (
      targets.some(({ secrets }) => secrets.includes(entry.name)) &&
      (!value || value === placeholder(entry.name))
    ) {
      throw new Error(
        `Missing or placeholder secret ${entry.name} in .dev.vars`,
      );
    }
  }

  let totalPushed = 0;
  for (const { target: config, secrets: configured } of targets) {
    const workerSecrets = configured.filter(
      (name) => !selectedSecretNames.size || selectedSecretNames.has(name),
    );
    if (workerSecrets.length === 0) {
      console.log(`⏭️  Skipping ${config} (no secrets required)\n`);
      continue;
    }

    console.log(`📦 ${config} (${workerSecrets.length} secrets)`);

    for (const secretName of workerSecrets) {
      const value = devVars.get(secretName);
      await run(secretName, value, env, config, dryRun);
      totalPushed++;
    }

    console.log("");
  }

  console.log(
    `\n✅ ${dryRun ? "Planned" : "Pushed"} ${totalPushed} secret${totalPushed !== 1 ? "s" : ""} across ${targets.length} worker${targets.length !== 1 ? "s" : ""}`,
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const options = parseArgs(process.argv.slice(2));
    await distributeSecrets(loadManifest(), await loadDevVars(), options);
  } catch (error) {
    console.error("Failed to push secrets", error);
    process.exitCode = 1;
  }
}
