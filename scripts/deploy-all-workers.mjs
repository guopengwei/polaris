#!/usr/bin/env node

import { spawn } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(__filename));

const MAX_RETRIES = 5;
const RETRY_DELAY = 5000;
export const APP_SOURCE_CONFIG = "wrangler.jsonc";
export const APP_BUILD_CONFIG = "build/server/wrangler.json";

// Deploy order based on dependencies (service bindings)
export const DEPLOYMENT_ORDER = [
  // Phase 1: Service workers (bound by main app)
  "wrangler.guideline.jsonc",
  "wrangler.deep-search.jsonc",
  "wrangler.ai.jsonc",
  "wrangler.doc.jsonc",
  "wrangler.second-opinion.jsonc",
  "wrangler.trials.jsonc",
  "wrangler.molecular-tumor-board.jsonc",
  "wrangler.pro-reports.jsonc",
  "wrangler.pdf.jsonc",
  "wrangler.case-refresh.jsonc",

  // Phase 2: Main application (depends on services)
  "wrangler.jsonc",

  // Phase 3: Queue consumers and scheduled workers (independent)
  "wrangler.payments.jsonc",
  "wrangler.notifications.jsonc",
  "wrangler.gemini-proxy.jsonc",
  "wrangler.payouts.jsonc",
  "wrangler.cohorts.jsonc",
  "wrangler.exports.jsonc",
  "wrangler.cleanup.jsonc",

  // Phase 4: Analytics worker (independent)
  "wrangler.analytics.jsonc",
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function parseJsonc(content) {
  return Function(`"use strict"; return (${content});`)();
}

function readWranglerConfig(configPath) {
  const absoluteConfigPath = join(projectRoot, configPath);
  return parseJsonc(readFileSync(absoluteConfigPath, "utf8"));
}

export function resolveDeploymentEnvironment(envName) {
  if (!envName || envName === "production") {
    return undefined;
  }
  return envName;
}

/**
 * Find all wrangler config files in the project root
 * Workers are deployed in a specific order to respect service bindings:
 * 1. Service workers (guideline, deep-search, ai, doc, second-opinion) - deployed first as they're bound to main app
 * 2. Main app - depends on service workers
 * 3. Queue consumers and scheduled workers - can be deployed in any order
 * 4. Analytics worker
 */
export function findWranglerConfigs() {
  const entries = readdirSync(projectRoot, { withFileTypes: true });

  const allConfigs = entries
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.startsWith("wrangler") &&
        entry.name.endsWith(".jsonc") &&
        !entry.name.endsWith(".jsonc.example"),
    )
    .map((entry) => entry.name);

  // Sort by deployment order, append any unexpected configs at the end
  return allConfigs.sort((a, b) => {
    const indexA = DEPLOYMENT_ORDER.indexOf(a);
    const indexB = DEPLOYMENT_ORDER.indexOf(b);

    // If both are in the order list, sort by position
    if (indexA !== -1 && indexB !== -1) {
      return indexA - indexB;
    }

    // Prioritize configs in the order list
    if (indexA !== -1) return -1;
    if (indexB !== -1) return 1;

    // For configs not in the list, sort alphabetically
    return a.localeCompare(b);
  });
}

export function findConfigsMissingEnvironment(configPaths, envName) {
  if (!envName) {
    return [];
  }

  return configPaths.filter((configPath) => {
    const config = readWranglerConfig(configPath);
    return !config.env || !(envName in config.env);
  });
}

/**
 * Parse command line arguments
 */
export function parseArgs(argv) {
  const options = { env: undefined, dryRun: false, skipBuild: false };
  // pnpm may forward a leading separator. Never discard trailing options.
  for (let index = argv[0] === "--" ? 1 : 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === "--env" || arg === "-e" || arg.startsWith("--env=")) {
      if (options.env) throw new Error("Duplicate deployment target");
      const env = arg.startsWith("--env=") ? arg.slice(6) : argv[++index];
      if (env !== "production" && env !== "staging")
        throw new Error("Expected --env staging or --env production");
      options.env = env;
    } else if (arg === "--dry-run" && !options.dryRun) {
      options.dryRun = true;
    } else if (arg === "--skip-build" && !options.skipBuild) {
      options.skipBuild = true;
    } else {
      throw new Error("Unknown or repeated deployment argument");
    }
  }
  if (!options.dryRun && !options.env)
    throw new Error("Specify --env staging or --env production, or --dry-run");
  return options;
}

/**
 * Execute a command and return a promise
 */
function execCommand(command, args, env = process.env) {
  return new Promise((resolve, reject) => {
    console.log(`\n▶️  ${command} ${args.join(" ")}\n`);

    const child = spawn(command, args, {
      cwd: projectRoot,
      env: {
        ...env,
        WRANGLER_LOG_PATH: ".wrangler/logs",
      },
      stdio: "inherit",
    });

    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} exited with code ${code}`));
      }
    });
  });
}

/**
 * Deploy a single worker
 */
export function buildDeployArgs(configPath, envName) {
  const args = [
    "exec",
    "wrangler",
    "deploy",
    "--config",
    resolveDeployConfigPath(configPath),
  ];

  if (envName) {
    args.push("--env", envName);
  }

  return args;
}

export function resolveDeployConfigPath(configPath) {
  if (configPath === APP_SOURCE_CONFIG) {
    return APP_BUILD_CONFIG;
  }

  return configPath;
}

export function mergeAppBuildEnvironment(sourceConfig, buildConfig, envName) {
  const environmentConfig = sourceConfig.env?.[envName];
  if (!environmentConfig) {
    throw new Error(`Source app config does not define env.${envName}`);
  }

  return {
    ...buildConfig,
    env: {
      ...(buildConfig.env ?? {}),
      [envName]: environmentConfig,
    },
  };
}

export function prepareAppBuildConfig(envName) {
  if (!envName) return;

  const sourcePath = join(projectRoot, APP_SOURCE_CONFIG);
  const buildPath = join(projectRoot, APP_BUILD_CONFIG);
  const sourceConfig = parseJsonc(readFileSync(sourcePath, "utf8"));
  const buildConfig = parseJsonc(readFileSync(buildPath, "utf8"));
  const mergedConfig = mergeAppBuildEnvironment(
    sourceConfig,
    buildConfig,
    envName,
  );

  writeFileSync(buildPath, `${JSON.stringify(mergedConfig, null, 2)}\n`);
}

export function checkBuildTarget(buildConfig, target) {
  const source = readWranglerConfig(APP_SOURCE_CONFIG);
  const expected = target === "staging" ? source.env.staging : source;
  if (
    buildConfig.name !== expected.name ||
    buildConfig.vars?.ENVIRONMENT !== target
  )
    throw new Error("App build does not match the requested deployment target");
}

function prepareBuild(target) {
  const built = readWranglerConfig(APP_BUILD_CONFIG);
  checkBuildTarget(built, target);
  prepareAppBuildConfig(resolveDeploymentEnvironment(target));
}

async function deployWorker(configPath, envName, run, environment) {
  const args = buildDeployArgs(configPath, envName);
  let success = false;
  let lastError;

  for (let i = 1; i <= MAX_RETRIES; i++) {
    try {
      if (i > 1) {
        console.log(
          `\n🔄 Retry attempt ${i}/${MAX_RETRIES} for ${configPath}...`,
        );
      }
      await run("pnpm", args, environment);
      success = true;
      break;
    } catch (error) {
      lastError = error;
      console.error(
        `\n⚠️  Deployment failed (attempt ${i}/${MAX_RETRIES}): ${error.message}`,
      );

      if (i < MAX_RETRIES) {
        console.log(`⏳ Waiting ${RETRY_DELAY / 1000}s before retrying...`);
        await sleep(RETRY_DELAY);
      }
    }
  }

  if (!success) {
    throw (
      lastError ||
      new Error(`Failed to deploy ${configPath} after ${MAX_RETRIES} attempts`)
    );
  }
}

async function openDeploymentGraph(target) {
  const [{ inventory }, { beginGraphDeployment, finishGraphDeployment }] =
    await Promise.all([
      import("./release/cutover.mjs"),
      import("./release/graph-attestation.mjs"),
    ]);
  const db = inventory(target);
  const generation = beginGraphDeployment(db.query);
  return () => finishGraphDeployment(db.query, generation, db.versions());
}

export async function deploy(
  argv,
  configs,
  {
    run = execCommand,
    prepare = prepareBuild,
    openGraph = openDeploymentGraph,
  } = {},
) {
  const { env, dryRun, skipBuild } = parseArgs(argv);
  const target = env ?? "production"; // Only a dry run can omit --env.
  const deploymentEnv = resolveDeploymentEnvironment(target);
  const missing = findConfigsMissingEnvironment(configs, deploymentEnv);
  if (!configs.length || missing.length)
    throw new Error(
      `Missing deployment configs for ${target}: ${missing.join(", ")}`,
    );

  if (dryRun) {
    if (!skipBuild) console.log(`[dry-run] ${target}: pnpm build`);
    for (const config of configs)
      console.log(
        `[dry-run] ${target}: pnpm ${buildDeployArgs(config, deploymentEnv).join(" ")}`,
      );
    return;
  }

  const environment = { ...process.env };
  if (environment.CLOUDFLARE_ENV && environment.CLOUDFLARE_ENV !== target)
    throw new Error("CLOUDFLARE_ENV conflicts with the deployment target");
  if (deploymentEnv) environment.CLOUDFLARE_ENV = deploymentEnv;
  else delete environment.CLOUDFLARE_ENV;
  if (!skipBuild) await run("pnpm", ["build"], environment);
  // Verify even --skip-build BEFORE deploying the first service.
  prepare(target);
  const finishGraph = await openGraph(target);
  for (const config of configs)
    await deployWorker(config, deploymentEnv, run, environment);
  await finishGraph();
}

export async function main(argv = process.argv.slice(2), dependencies = {}) {
  const configs = findWranglerConfigs();
  if (configs.join() !== DEPLOYMENT_ORDER.join())
    throw new Error(
      "Worker graph does not match the approved deployment order",
    );
  await deploy(argv, configs, dependencies);
}

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main().catch((error) => {
    console.error("\n❌ Deployment failed:", error.message);
    process.exitCode = 1;
  });
}
