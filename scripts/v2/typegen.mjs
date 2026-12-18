import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { v2Order, validateV2Configs } from "../release/v2-config.mjs";

validateV2Configs();
const out = ".wrangler/v2-types";
mkdirSync(out, { recursive: true });
function run(args, target = "v2") {
  execFileSync("pnpm", ["exec", ...args], {
    env: { ...process.env, POLARIS_TARGET: target },
    stdio: "inherit",
  });
}
for (const file of v2Order) {
  const role = file.split(".")[1];
  run([
    "wrangler",
    "types",
    out + "/" + role + ".d.ts",
    "--config",
    file,
    "--env",
    "development",
    "--include-runtime=false",
    "--env-interface",
    "CareSpace_" + role,
  ]);
}
try {
  run(["react-router", "typegen"]);
  rmSync(out + "/routes", { recursive: true, force: true });
  cpSync(".react-router/types", out + "/routes", { recursive: true });
} finally {
  run(["react-router", "typegen"], "v1");
}
