#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const projectRoot = resolve(import.meta.dirname, "../..");
const requiredQueues = [
  "polaris-case-refresh",
  "polaris-case-refresh-dead-letter",
  "polaris-case-refresh-staging",
  "polaris-case-refresh-dead-letter-staging",
  "polaris-campaign-exports-dead-letter-staging",
];
const target = process.argv[2];
if (target && !["production", "staging"].includes(target))
  throw new Error("Unknown queue environment");
const listed = execFileSync("pnpm", ["exec", "wrangler", "queues", "list"], {
  cwd: projectRoot,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "inherit"],
});
for (const queue of requiredQueues) {
  if (target && queue.endsWith("-staging") !== (target === "staging")) continue;
  const exists = listed
    .split(/\r?\n/u)
    .some((line) => line.split(/\s+/u).includes(queue));
  if (!exists) {
    execFileSync("pnpm", ["exec", "wrangler", "queues", "create", queue], {
      cwd: projectRoot,
      stdio: "inherit",
    });
  }
}
