#!/usr/bin/env node

import { access, mkdir, rename } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
const stateDirectory = path.join(projectRoot, ".wrangler", "state");
const write = process.argv.slice(2).includes("--write");

async function exists(target) {
  try {
    await access(target);
    return true;
  } catch {
    return false;
  }
}

export async function repairWranglerState({ now = new Date() } = {}) {
  if (!(await exists(stateDirectory))) {
    return { mode: write ? "write" : "report-only", state: "not-found" };
  }

  const timestamp = now.toISOString().replaceAll(":", "-");
  const backupDirectory = path.join(
    projectRoot,
    ".wrangler",
    `state-backup-${timestamp}`,
  );
  if (!write) {
    return {
      mode: "report-only",
      state: "ready",
      source: stateDirectory,
      backup: backupDirectory,
    };
  }

  await rename(stateDirectory, backupDirectory);
  await mkdir(stateDirectory, { recursive: true });
  return {
    mode: "write",
    state: "reinitialized",
    source: stateDirectory,
    backup: backupDirectory,
  };
}

if (
  process.argv[1] &&
  fileURLToPath(import.meta.url) === path.resolve(process.argv[1])
) {
  repairWranglerState()
    .then((result) =>
      process.stdout.write(`${JSON.stringify(result, null, 2)}\n`),
    )
    .catch((error) => {
      console.error(
        error instanceof Error ? error.message : "wrangler_state_repair_failed",
      );
      process.exitCode = 1;
    });
}
