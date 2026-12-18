import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { validateV2Configs } from "../release/v2-config.mjs";

import { bindBuildDatabase, outputs, verifyBuild } from "./verify-build.mjs";

const redirect = ".wrangler/deploy/config.json";
const previous = existsSync(redirect) ? readFileSync(redirect) : null;
validateV2Configs();
const environment = process.env.CLOUDFLARE_ENV ?? "development";
const env = {
  ...process.env,
  CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: "false",
  POLARIS_TARGET: "v2",
  CLOUDFLARE_ENV: environment,
};
if (environment === "production") delete env.CLOUDFLARE_ENV;
try {
  execFileSync("pnpm", ["exec", "react-router", "build"], {
    stdio: "inherit",
    env,
  });
  bindBuildDatabase(environment);
  verifyBuild(environment);
} finally {
  // The Vite plugin writes local preview secrets for every Worker by default.
  // v2:start creates fresh, isolated development secrets after compilation.
  for (const role of outputs)
    rmSync("build-v2/" + role + "/.dev.vars", { force: true });
  if (previous) writeFileSync(redirect, previous);
  else rmSync(redirect, { force: true });
}
