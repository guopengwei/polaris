import { spawn } from "node:child_process";

import { resolveDeployConfigPath } from "./deploy-all-workers.mjs";

const MAX_RETRIES = 5;
const RETRY_DELAY = 5000;

function runCommand(command, args, env = process.env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: "inherit", env, shell: true });
    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Command failed with exit code ${code}`));
    });
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function buildDeployArgs(configPath = "wrangler.jsonc") {
  return ["deploy", "--config", resolveDeployConfigPath(configPath)];
}

export async function main() {
  console.log("Building...");
  await runCommand("pnpm", ["run", "build"], { ...process.env });

  let success = false;
  for (let i = 1; i <= MAX_RETRIES; i++) {
    try {
      console.log(`Deploying (attempt ${i}/${MAX_RETRIES})...`);
      await runCommand("wrangler", buildDeployArgs(), {
        ...process.env,
        NODE_ENV: "production",
        WRANGLER_LOG_PATH: ".wrangler/logs",
      });
      success = true;
      console.log("Deployment successful!");
      break;
    } catch (e) {
      const error = e instanceof Error ? e : new Error(String(e));
      console.error(
        `Deployment failed (attempt ${i}/${MAX_RETRIES}):`,
        error.message,
      );
      if (i < MAX_RETRIES) {
        console.log(`Retrying in ${RETRY_DELAY / 1000} seconds...`);
        await sleep(RETRY_DELAY);
      }
    }
  }

  if (!success) {
    console.error("Max retries reached. Deployment failed.");
    process.exit(1);
  }
}

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main().catch((e) => {
    const error = e instanceof Error ? e : new Error(String(e));
    console.error("Build failed:", error.message);
    process.exit(1);
  });
}
