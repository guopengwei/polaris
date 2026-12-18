import { execFileSync } from "node:child_process";
import { releaseTarget } from "../deploy-all-workers.mjs";

const target = releaseTarget();
if (target.id === "v2") {
  await import("../v2/build.mjs");
} else {
  execFileSync("pnpm", ["exec", "react-router", "build"], { stdio: "inherit" });
  execFileSync(
    process.execPath,
    ["scripts/quality/check-required-gates.mjs", "stamp"],
    { stdio: "inherit" },
  );
}
