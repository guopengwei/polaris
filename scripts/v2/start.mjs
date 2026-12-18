import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { validateV2Environment } from "../release/v2-config.mjs";
import { fixturePort, localState } from "./local-state.mjs";
import { verifyBuild } from "./verify-build.mjs";

verifyBuild("development");
writeFileSync(
  "build-v2/server/.dev.vars",
  validateV2Environment()
    .map((name) => name + "=" + randomBytes(32).toString("hex") + "\n")
    .join(""),
  { mode: 0o600 },
);
execFileSync(
  "pnpm",
  [
    "exec",
    "wrangler",
    "dev",
    "--local",
    "--ip",
    "127.0.0.1",
    "--port",
    String(fixturePort),
    "--inspector-port",
    String(fixturePort === 8896 ? 9416 : 9436),
    "--persist-to",
    localState(),
    ...["server", "workflows", "ops"].flatMap((role) => [
      "-c",
      `build-v2/${role}/wrangler.json`,
    ]),
  ],
  { stdio: "inherit" },
);
