#!/usr/bin/env node

import { spawn } from "node:child_process";
import { readdirSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(__filename));

/**
 * Find all wrangler config files in the project root
 */
function findWranglerConfigs() {
  const entries = readdirSync(projectRoot, { withFileTypes: true });
  const priorityOrder = [
    "wrangler.guideline.jsonc",
    "wrangler.deep-search.jsonc",
    "wrangler.jsonc",
  ];
  return entries
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.startsWith("wrangler") &&
        entry.name.endsWith(".jsonc") &&
        !entry.name.endsWith(".jsonc.example"),
    )
    .map((entry) => entry.name)
    .sort((a, b) => {
      const indexA = priorityOrder.indexOf(a);
      const indexB = priorityOrder.indexOf(b);
      if (indexA !== -1 || indexB !== -1) {
        if (indexA === -1) return 1;
        if (indexB === -1) return -1;
        return indexA - indexB;
      }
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

  await execCommand("pnpm", args);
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
  console.log(`\n${"=".repeat(50)}`);
  console.log("📊 Deployment Summary");
  console.log("=".repeat(50));
  console.log(`✅ Successful: ${successCount}/${wranglerConfigs.length}`);

  if (failures.length > 0) {
    console.log(`❌ Failed: ${failures.length}/${wranglerConfigs.length}`);
    console.log("\nFailed deployments:");
    for (const { config, error } of failures) {
      console.log(`   • ${config}: ${error.message}`);
    }
    process.exitCode = 1;
  } else {
    console.log("\n🎉 All workers deployed successfully!");
  }
}

main().catch((error) => {
  console.error("\n❌ Deployment failed:", error.message);
  process.exitCode = 1;
});
