#!/usr/bin/env node

import { spawn } from "node:child_process";
import {
  existsSync,
  readdirSync,
  readFileSync,
  unlinkSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  collectProductionValues,
  loadDeploymentManifest,
  validateEnvironmentConfigs,
  writeEnvironmentConfig,
} from "./deploy/environment-config.mjs";

const __filename = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(__filename));

const MAX_RETRIES = 5;
const RETRY_DELAY = 5000;
export const APP_SOURCE_CONFIG = "wrangler.jsonc";
export const APP_BUILD_CONFIG = "build/server/wrangler.json";
export const DEFAULT_RESOURCE_MANIFEST = "config/deployment-resources.json";

export const DEPLOYMENT_ORDER = [
  "wrangler.guideline.jsonc",
  "wrangler.deep-search.jsonc",
  "wrangler.ai.jsonc",
  "wrangler.doc.jsonc",
  "wrangler.api.jsonc",
  "wrangler.second-opinion.jsonc",
  "wrangler.jsonc",
  "wrangler.payments.jsonc",
  "wrangler.notifications.jsonc",
  "wrangler.pdf.jsonc",
  "wrangler.pro-reports.jsonc",
  "wrangler.gemini-proxy.jsonc",
  "wrangler.trials.jsonc",
  "wrangler.payouts.jsonc",
  "wrangler.cohorts.jsonc",
  "wrangler.exports.jsonc",
  "wrangler.molecular-tumor-board.jsonc",
  "wrangler.cleanup.jsonc",
  "wrangler.analytics.jsonc",
  "wrangler.analytics-cost.jsonc",
  "wrangler.analytics-stream.jsonc",
  "wrangler.analytics-doc-ingestion.jsonc",
  "wrangler.analytics-queue.jsonc",
  "wrangler.analytics-smoke.jsonc",
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function parseJsonc(content) {
  let withoutComments = "";
  let inString = false;
  let escaped = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let index = 0; index < content.length; index += 1) {
    const character = content[index];
    const next = content[index + 1];
    if (inLineComment) {
      if (character === "\n" || character === "\r") {
        inLineComment = false;
        withoutComments += character;
      }
      continue;
    }
    if (inBlockComment) {
      if (character === "*" && next === "/") {
        inBlockComment = false;
        index += 1;
      } else if (character === "\n" || character === "\r") {
        withoutComments += character;
      }
      continue;
    }
    if (inString) {
      withoutComments += character;
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === '"') {
        inString = false;
      }
      continue;
    }
    if (character === '"') {
      inString = true;
      withoutComments += character;
      continue;
    }
    if (character === "/" && next === "/") {
      inLineComment = true;
      index += 1;
      continue;
    }
    if (character === "/" && next === "*") {
      inBlockComment = true;
      index += 1;
      continue;
    }
    withoutComments += character;
  }

  let json = "";
  inString = false;
  escaped = false;
  for (let index = 0; index < withoutComments.length; index += 1) {
    const character = withoutComments[index];
    if (inString) {
      json += character;
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === '"') {
        inString = false;
      }
      continue;
    }
    if (character === '"') {
      inString = true;
      json += character;
      continue;
    }
    if (character === ",") {
      let lookahead = index + 1;
      while (/\s/u.test(withoutComments[lookahead] ?? "")) {
        lookahead += 1;
      }
      if (["]", "}"].includes(withoutComments[lookahead] ?? "")) {
        continue;
      }
    }
    json += character;
  }
  return JSON.parse(json);
}

function readWranglerConfig(configPath) {
  return parseJsonc(readFileSync(join(projectRoot, configPath), "utf8"));
}

export function resolveDeploymentEnvironment(envName) {
  if (envName === undefined) return undefined;
  const value = envName.trim();
  if (!value) {
    throw new Error("Deployment environment must not be empty");
  }
  return value === "production" ? undefined : value;
}

export function findWranglerConfigs() {
  const allConfigs = readdirSync(projectRoot, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.startsWith("wrangler") &&
        entry.name.endsWith(".jsonc") &&
        !entry.name.endsWith(".jsonc.example"),
    )
    .map((entry) => entry.name);
  const unexpected = allConfigs.filter(
    (config) => !DEPLOYMENT_ORDER.includes(config),
  );
  const missing = DEPLOYMENT_ORDER.filter(
    (config) => !allConfigs.includes(config),
  );
  if (unexpected.length > 0 || missing.length > 0) {
    throw new Error(
      [
        "Wrangler config inventory does not match the reviewed deployment order.",
        ...(unexpected.length > 0
          ? [`Unexpected: ${unexpected.join(", ")}`]
          : []),
        ...(missing.length > 0 ? [`Missing: ${missing.join(", ")}`] : []),
      ].join("\n"),
    );
  }
  return [...DEPLOYMENT_ORDER];
}

export function findConfigsMissingEnvironment(configPaths, envName) {
  if (!envName) return [];
  return configPaths.filter((configPath) => {
    const config = readWranglerConfig(configPath);
    return !config.env || !(envName in config.env);
  });
}

export function parseArgs(argv) {
  const options = {
    env: undefined,
    dryRun: false,
    skipBuild: false,
    preflightOnly: false,
    resourceManifest: DEFAULT_RESOURCE_MANIFEST,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--") {
      if (index !== argv.length - 1) {
        throw new Error("Unexpected deployment arguments after --");
      }
      break;
    }
    if (arg === "--env" || arg === "-e") {
      const value = argv[index + 1]?.trim();
      if (!value) throw new Error(`${arg} requires an environment name`);
      options.env = value;
      index += 1;
    } else if (arg.startsWith("--env=")) {
      const value = arg.slice("--env=".length).trim();
      if (!value) throw new Error("--env requires an environment name");
      options.env = value;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--skip-build") {
      options.skipBuild = true;
    } else if (arg === "--preflight-only") {
      options.preflightOnly = true;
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

  if (options.preflightOnly && options.dryRun) {
    throw new Error(
      "--preflight-only cannot be combined with --dry-run because real validation would be skipped",
    );
  }
  return options;
}

function execCommand(command, args, cwd = projectRoot) {
  return new Promise((resolve, reject) => {
    console.log(`\n▶️  ${command} ${args.join(" ")}\n`);
    const child = spawn(command, args, {
      cwd,
      env: {
        ...process.env,
        WRANGLER_LOG_PATH: ".wrangler/logs",
      },
      stdio: "inherit",
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} exited with code ${code}`));
    });
  });
}

function execCommandCapture(command, args, cwd = projectRoot) {
  return new Promise((resolve, reject) => {
    console.log(`\n▶️  ${command} ${args.join(" ")}\n`);
    const child = spawn(command, args, {
      cwd,
      env: {
        ...process.env,
        WRANGLER_LOG_PATH: ".wrangler/logs",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      const text = String(chunk);
      stdout += text;
      process.stdout.write(text);
    });
    child.stderr.on("data", (chunk) => {
      const text = String(chunk);
      stderr += text;
      process.stderr.write(text);
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve({ stdout, stderr });
      else {
        reject(
          new Error(
            `${command} exited with code ${code}: ${(stderr || stdout).trim()}`,
          ),
        );
      }
    });
  });
}

export function parsePendingMigrationNames(output) {
  return [
    ...new Set(output.match(/\b\d{4}_[A-Za-z0-9_.-]+\.sql\b/gu) ?? []),
  ];
}

export function resolveMigrationsDirectory(configPath, config) {
  const database = config.d1_databases?.find(
    (candidate) => candidate.binding === "DB",
  );
  if (!database) {
    throw new Error(`${configPath} does not define the DB D1 binding`);
  }
  return join(
    projectRoot,
    dirname(configPath),
    database.migrations_dir ?? "migrations",
  );
}

async function assertRemoteMigrationsCurrent(configPath) {
  const config = readWranglerConfig(configPath);
  const migrationsDirectory = resolveMigrationsDirectory(configPath, config);
  if (!existsSync(migrationsDirectory)) {
    throw new Error(
      `D1 migrations directory does not exist for ${configPath}: ${migrationsDirectory}`,
    );
  }
  const { stdout, stderr } = await execCommandCapture("pnpm", [
    "exec",
    "wrangler",
    "d1",
    "migrations",
    "list",
    "DB",
    "--remote",
    "--config",
    configPath,
  ]);
  const pending = parsePendingMigrationNames(`${stdout}\n${stderr}`);
  if (pending.length > 0) {
    throw new Error(
      [
        "Remote D1 has unapplied migrations. Deployment is blocked before any worker is changed.",
        ...pending.map((migration) => `- ${migration}`),
        "Apply and verify migrations using the database runbook, then rerun the deployment.",
      ].join("\n"),
    );
  }
}

function loadConfigRecords(configPaths) {
  return configPaths.map((configPath) => ({
    configPath,
    config: readWranglerConfig(configPath),
  }));
}

function loadNamedEnvironmentManifest(environmentName, manifestPath) {
  try {
    return loadDeploymentManifest(
      join(projectRoot, manifestPath),
      environmentName,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      [
        `Named environment "${environmentName}" requires a complete resource manifest.`,
        `Copy config/deployment-resources.example.json to ${manifestPath}, replace every placeholder with provisioned non-production resources, and keep that file out of git.`,
        message,
      ].join("\n"),
    );
  }
}

function prepareDeploymentConfigs(
  configPaths,
  environmentName,
  manifestEnvironment,
  options = {},
) {
  if (!environmentName) {
    return configPaths.map((configPath) => ({
      configPath,
      deployConfigPath: resolveDeployConfigPath(configPath),
      generated: false,
    }));
  }

  const prepared = [];
  try {
    for (const configPath of configPaths) {
      const sourcePath =
        options.useSourceAppConfig && configPath === APP_SOURCE_CONFIG
          ? APP_SOURCE_CONFIG
          : resolveDeployConfigPath(configPath);
      const deployConfigPath = writeEnvironmentConfig({
        config: readWranglerConfig(sourcePath),
        configKey: configPath,
        environmentName,
        manifestEnvironment,
        sourcePath,
        productionValues: options.productionValues,
      });
      prepared.push({ configPath, deployConfigPath, generated: true });
    }
    return prepared;
  } catch (error) {
    cleanupGeneratedConfigs(prepared);
    throw error;
  }
}

function prepareMigrationConfig(
  environmentName,
  manifestEnvironment,
  productionValues,
) {
  if (!environmentName) {
    return {
      configPath: APP_SOURCE_CONFIG,
      deployConfigPath: APP_SOURCE_CONFIG,
      generated: false,
    };
  }
  const deployConfigPath = writeEnvironmentConfig({
    config: readWranglerConfig(APP_SOURCE_CONFIG),
    configKey: APP_SOURCE_CONFIG,
    environmentName,
    manifestEnvironment,
    sourcePath: APP_SOURCE_CONFIG,
    productionValues,
  });
  return {
    configPath: APP_SOURCE_CONFIG,
    deployConfigPath,
    generated: true,
  };
}

function cleanupGeneratedConfigs(configs) {
  for (const config of configs) {
    if (!config.generated) continue;
    try {
      unlinkSync(join(projectRoot, config.deployConfigPath));
    } catch (error) {
      if (error && typeof error === "object" && error.code === "ENOENT") {
        continue;
      }
      console.warn(
        `Unable to remove generated config ${config.deployConfigPath}: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}

async function preflightDeployment(configs, dryRun) {
  console.log("\n🛡️  Preflighting every worker before deployment...");
  for (const config of configs) {
    const args = buildDeployArgs(config.deployConfigPath, true);
    if (dryRun) {
      console.log(`ℹ️  [dry-run] Would validate: pnpm ${args.join(" ")}`);
      continue;
    }
    await execCommand("pnpm", args);
    console.log(`✅ Preflight passed: ${config.configPath}`);
  }
}

export function buildDeployArgs(configPath, wranglerDryRun = false) {
  const args = [
    "exec",
    "wrangler",
    "deploy",
    "--config",
    resolveDeployConfigPath(configPath),
  ];
  if (wranglerDryRun) args.push("--dry-run");
  return args;
}

export function resolveDeployConfigPath(configPath) {
  return configPath === APP_SOURCE_CONFIG ? APP_BUILD_CONFIG : configPath;
}

async function deployWorker(configPath, dryRun) {
  const args = buildDeployArgs(configPath);
  if (dryRun) {
    console.log(`ℹ️  [dry-run] Would deploy: pnpm ${args.join(" ")}`);
    return;
  }

  let lastError;
  for (let attempt = 1; attempt <= MAX_RETRIES; attempt += 1) {
    try {
      if (attempt > 1) {
        console.log(
          `\n🔄 Retry attempt ${attempt}/${MAX_RETRIES} for ${configPath}...`,
        );
      }
      await execCommand("pnpm", args);
      return;
    } catch (error) {
      lastError = error;
      console.error(
        `\n⚠️  Deployment failed (attempt ${attempt}/${MAX_RETRIES}): ${error instanceof Error ? error.message : String(error)}`,
      );
      if (attempt < MAX_RETRIES) {
        await sleep(RETRY_DELAY);
      }
    }
  }
  throw (
    lastError ??
    new Error(`Failed to deploy ${configPath} after ${MAX_RETRIES} attempts`)
  );
}

async function main() {
  const { env, dryRun, skipBuild, preflightOnly, resourceManifest } = parseArgs(
    process.argv.slice(2),
  );
  const deploymentEnv = resolveDeploymentEnvironment(env);
  const environmentLabel = deploymentEnv ?? "production";
  console.log(`🚀 Polaris multi-worker deployment (${environmentLabel})`);

  const wranglerConfigs = findWranglerConfigs();
  const sourceConfigRecords = loadConfigRecords(wranglerConfigs);
  const productionValues = collectProductionValues(
    sourceConfigRecords.map(({ config }) => config),
  );
  const manifestEnvironment = deploymentEnv
    ? loadNamedEnvironmentManifest(deploymentEnv, resourceManifest)
    : undefined;
  if (deploymentEnv && manifestEnvironment) {
    const issues = validateEnvironmentConfigs({
      configs: sourceConfigRecords,
      environmentName: deploymentEnv,
      manifestEnvironment,
    });
    if (issues.length > 0) {
      throw new Error(
        [
          `Cannot deploy named environment "${deploymentEnv}" because its isolated resource configuration is incomplete or unsafe:`,
          ...issues.map((issue) => `- ${issue}`),
        ].join("\n"),
      );
    }
  }

  if (!skipBuild) {
    if (dryRun) console.log("ℹ️  [dry-run] Would run: pnpm build");
    else await execCommand("pnpm", ["build"]);
  }

  let deploymentConfigs = [];
  let migrationConfig;
  try {
    deploymentConfigs = prepareDeploymentConfigs(
      wranglerConfigs,
      deploymentEnv,
      manifestEnvironment,
      { useSourceAppConfig: dryRun, productionValues },
    );
    migrationConfig = dryRun
      ? undefined
      : prepareMigrationConfig(
          deploymentEnv,
          manifestEnvironment,
          productionValues,
        );

    await preflightDeployment(deploymentConfigs, dryRun);
    if (migrationConfig) {
      await assertRemoteMigrationsCurrent(migrationConfig.deployConfigPath);
      console.log("✅ Remote D1 has no pending migrations");
    }
    if (preflightOnly) {
      console.log("✅ Deployment preflight completed; no workers changed.");
      return;
    }

    let successCount = 0;
    let failure;
    for (const config of deploymentConfigs) {
      try {
        await deployWorker(config.deployConfigPath, dryRun);
        successCount += 1;
        console.log(`✅ Successfully deployed: ${config.configPath}`);
      } catch (error) {
        failure = { config: config.configPath, error };
        console.error(
          `Stopping after ${config.configPath} failed to avoid expanding a partial release.`,
        );
        break;
      }
    }

    console.log(
      `Deployment summary: ${successCount}/${deploymentConfigs.length} workers succeeded.`,
    );
    if (failure) {
      throw new Error(
        `${failure.config} failed: ${failure.error instanceof Error ? failure.error.message : String(failure.error)}. Follow the partial-release recovery runbook before retrying.`,
      );
    }
  } finally {
    cleanupGeneratedConfigs(deploymentConfigs);
    if (migrationConfig) cleanupGeneratedConfigs([migrationConfig]);
  }
}

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main().catch((error) => {
    console.error(
      "\n❌ Deployment failed:",
      error instanceof Error ? error.message : String(error),
    );
    process.exitCode = 1;
  });
}
