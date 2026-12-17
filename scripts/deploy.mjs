import {
  APP_SOURCE_CONFIG,
  deploy,
  buildDeployArgs as workerArgs,
} from "./deploy-all-workers.mjs";

export function buildDeployArgs(
  configPath = APP_SOURCE_CONFIG,
  envName = undefined,
) {
  return workerArgs(configPath, envName).slice(2);
}

export async function main(argv = process.argv.slice(2), dependencies = {}) {
  await deploy(argv, [APP_SOURCE_CONFIG], dependencies);
}

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main().catch((error) => {
    console.error("Deployment failed:", error.message);
    process.exitCode = 1;
  });
}
