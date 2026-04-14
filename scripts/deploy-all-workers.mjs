#!/usr/bin/env node

import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(__filename));

const MAX_RETRIES = 5;
const RETRY_DELAY = 5000;

// Deploy order based on dependencies (service bindings)
export const DEPLOYMENT_ORDER = [
  // Phase 1: Service workers (bound by main app)
  "wrangler.guideline.jsonc",
  "wrangler.deep-search.jsonc",
  "wrangler.ai.jsonc",
  "wrangler.doc.jsonc",
  "wrangler.api.jsonc",

  // Phase 2: Main application (depends on services)
  "wrangler.jsonc",

  // Phase 3: Queue consumers (independent)
  "wrangler.payments.jsonc",
  "wrangler.notifications.jsonc",
  "wrangler.pdf.jsonc",
  "wrangler.pro-reports.jsonc",
  "wrangler.gemini-proxy.jsonc",
  "wrangler.trials.jsonc",
  "wrangler.payouts.jsonc",
  "wrangler.cohorts.jsonc",
  "wrangler.exports.jsonc",

  // Phase 4: Analytics workers (independent)
  "wrangler.analytics-cost.jsonc",
  "wrangler.analytics-stream.jsonc",
  "wrangler.analytics-doc-ingestion.jsonc",
  "wrangler.analytics-queue.jsonc",
  "wrangler.analytics-smoke.jsonc",
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Find all wrangler config files in the project root
 * Workers are deployed in a specific order to respect service bindings:
 * 1. Service workers (guideline, deep-search, ai, doc, api) - deployed first as they're bound to main app
 * 2. Main app - depends on service workers
 * 3. Queue consumers - can be deployed in any order
 * 4. Analytics workers - can be deployed in any order
 */
function findWranglerConfigs() {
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

/**
 * Parse command line arguments
 */
function parseArgs(argv) {
  const options = {
    env: undefined,
    dryRun: false,
    skipBuild: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--") {
      // End of options
    } else if (arg === "--env" || arg === "-e") {
      options.env = argv[index + 1];
      index += 1;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--skip-build") {
      options.skipBuild = true;
    } else {
      console.warn(`Unknown argument "${arg}"`);
    }
  }

  return options;
}

/**
 * Execute a command and return a promise
 */
function execCommand(command, args, cwd = projectRoot) {
  return new Promise((resolve, reject) => {
    console.log(`\n▶️  ${command} ${args.join(" ")}\n`);

    const child = spawn(command, args, {
      cwd,
      stdio: "inherit",
      shell: true,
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
async function deployWorker(configPath, envName, dryRun) {
  const args = ["wrangler", "deploy"];

  if (configPath !== "wrangler.jsonc") {
    args.push("--config", configPath);
  }

  if (envName) {
    args.push("--env", envName);
  }

  if (dryRun) {
    console.log(`ℹ️  [dry-run] Would deploy: pnpm ${args.join(" ")}`);
    return;
  }

  let success = false;
  let lastError;

  for (let i = 1; i <= MAX_RETRIES; i++) {
    try {
      if (i > 1) {
        console.log(
          `\n🔄 Retry attempt ${i}/${MAX_RETRIES} for ${configPath}...`,
        );
      }
      await execCommand("pnpm", args);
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

/**
 * Main deployment function
 */
async function main() {
  const { env, dryRun, skipBuild } = parseArgs(process.argv.slice(2));

  console.log("🚀 Polaris Multi-Worker Deployment");
  console.log("===================================\n");

  if (dryRun) {
    console.log("🔍 DRY RUN MODE - No actual deployments will occur\n");
  }

  if (env) {
    console.log(`📦 Environment: ${env}`);
  } else {
    console.log("📦 Environment: default (production)");
  }

  // Step 1: Build the application (only for main app)
  if (!skipBuild) {
    console.log("\n📦 Building application...");
    if (!dryRun) {
      await execCommand("pnpm", ["react-router", "build"]);
    } else {
      console.log("ℹ️  [dry-run] Would run: pnpm react-router build");
    }
  } else {
    console.log("\n⏭️  Skipping build (--skip-build flag provided)");
  }

  // Step 2: Find all wrangler configs
  const wranglerConfigs = findWranglerConfigs();

  if (wranglerConfigs.length === 0) {
    throw new Error("❌ No wrangler config files found!");
  }

  console.log(`\n📋 Found ${wranglerConfigs.length} worker(s) to deploy:`);
  for (const config of wranglerConfigs) {
    console.log(`   • ${config}`);
  }

  // Step 3: Deploy all workers
  console.log("\n🚢 Deploying workers...\n");

  let successCount = 0;
  const failures = [];

  for (const config of wranglerConfigs) {
    try {
      await deployWorker(config, env, dryRun);
      successCount++;
      console.log(`✅ Successfully deployed: ${config}\n`);
    } catch (error) {
      failures.push({ config, error });
      console.error(`❌ Failed to deploy ${config}:`, error.message, "\n");

      // Ask if we should continue
      if (!dryRun) {
        console.log("⚠️  Continuing with remaining workers...\n");
      }
    }
  }

  // Step 4: Summary
  console.log(`\n${"=".repeat(60)}`);
  console.log("📊 Deployment Summary");
  console.log("=".repeat(60));
  console.log(`Total workers: ${wranglerConfigs.length}`);
  console.log(`✅ Successful: ${successCount}`);
  console.log(`❌ Failed: ${failures.length}`);

  if (failures.length > 0) {
    console.log(`\n${"=".repeat(60)}`);
    console.log("❌ Failed Deployments:");
    console.log("=".repeat(60));
    for (const { config, error } of failures) {
      console.log(`\n   Worker: ${config}`);
      console.log(`   Error: ${error.message}`);
    }
    console.log(`\n${"=".repeat(60)}`);
    console.log(
      "\n⚠️  Some workers failed to deploy. Please check the errors above.",
    );
    process.exitCode = 1;
  } else {
    console.log(`\n${"=".repeat(60)}`);
    console.log("🎉 All workers deployed successfully!");
    if (!dryRun && env) {
      console.log(`\nEnvironment: ${env}`);
    }
  }

  console.log(`\n${"=".repeat(60)}\n`);
}

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main().catch((error) => {
    console.error("\n❌ Deployment failed:", error.message);
    process.exitCode = 1;
  });
}
