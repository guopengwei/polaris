import { execFileSync } from "node:child_process";
import { releaseTarget } from "../deploy-all-workers.mjs";
import "../quality/build-target.mjs";

const target = releaseTarget();

const env = { ...process.env };
const args = process.argv.slice(2);
if (target.id === "v2") {
  if (args.length)
    throw new Error("Select the v2 version target with CLOUDFLARE_ENV");
  const { verifyDeployment } = await import("../v2/verify-build.mjs");
  verifyDeployment(env.CLOUDFLARE_ENV);
  delete env.CLOUDFLARE_ENV;
  args.push("--config", target.build);
}
execFileSync("pnpm", ["exec", "wrangler", "versions", "upload", ...args], {
  env,
  stdio: "inherit",
});
