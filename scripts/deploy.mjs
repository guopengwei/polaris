import { spawn } from "node:child_process";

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

const MAX_RETRIES = 5;
const RETRY_DELAY = 5000;

try {
  console.log("Building...");
  await runCommand("pnpm", ["run", "build"], { ...process.env });

  let success = false;
  for (let i = 1; i <= MAX_RETRIES; i++) {
    try {
      console.log(`Deploying (attempt ${i}/${MAX_RETRIES})...`);
      await runCommand("wrangler", ["deploy"], {
        ...process.env,
        NODE_ENV: "production",
        WRANGLER_LOG_PATH: ".wrangler/logs",
      });
      success = true;
      console.log("Deployment successful!");
      break;
    } catch (e) {
      console.error(
        `Deployment failed (attempt ${i}/${MAX_RETRIES}):`,
        e.message,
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
} catch (e) {
  console.error("Build failed:", e.message);
  process.exit(1);
}
