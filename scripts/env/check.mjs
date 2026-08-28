#!/usr/bin/env node

import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(dirname(__filename)));

const manifestPath = join(projectRoot, "config/env.manifest.json");
const devVarsPath = join(projectRoot, ".dev.vars");
const examplePath = join(projectRoot, ".dev.vars.example");

function parseEnv(content) {
  const result = new Map();

  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0 || line.startsWith("#")) {
      continue;
    }

    const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!match) {
      continue;
    }

    const [, key, rawValue] = match;
    let value = rawValue.trim();

    // Remove inline comments unless they are inside quotes.
    if (value.startsWith('"') || value.startsWith("'")) {
      const quote = value[0];
      if (value.endsWith(quote)) {
        value = value.slice(1, -1);
      }
    } else {
      const hashIndex = value.indexOf("#");
      if (hashIndex !== -1) {
        value = value.slice(0, hashIndex).trim();
      }
    }

    result.set(key, value);
  }

  return result;
}

async function loadManifest() {
  const raw = await readFile(manifestPath, "utf8");
  return JSON.parse(raw);
}

function buildManifestKeys(manifest) {
  return [
    ...(manifest.vars ?? []).map((entry) => entry.name),
    ...(manifest.secrets ?? []).map((entry) => entry.name),
  ];
}

async function main() {
  if (!existsSync(devVarsPath)) {
    console.error(
      `❌ Missing .dev.vars. Copy ${examplePath} and fill in the required values.`,
    );
    process.exitCode = 1;
    return;
  }

  const manifest = await loadManifest();
  const manifestKeys = buildManifestKeys(manifest);
  const content = await readFile(devVarsPath, "utf8");
  const values = parseEnv(content);

  const missingKeys = [];
  for (const key of manifestKeys) {
    if (!values.has(key) || values.get(key) === "") {
      missingKeys.push(key);
    }
  }

  const extraKeys = [];
  for (const key of values.keys()) {
    if (!manifestKeys.includes(key)) {
      extraKeys.push(key);
    }
  }

  const invalidKeys = [];
  const runAllV2Percent = values.get("RUN_ALL_ORCHESTRATION_V2_PERCENT");
  if (
    runAllV2Percent !== undefined &&
    (!/^\d{1,3}$/u.test(runAllV2Percent) ||
      Number(runAllV2Percent) < 0 ||
      Number(runAllV2Percent) > 100)
  ) {
    invalidKeys.push(
      "RUN_ALL_ORCHESTRATION_V2_PERCENT must be an integer from 0 to 100",
    );
  }

  if (missingKeys.length > 0) {
    console.error("❌ Missing environment entries:");
    for (const key of missingKeys) {
      console.error(`  - ${key}`);
    }
  }

  if (extraKeys.length > 0) {
    console.warn(
      "⚠️  Extra keys found in .dev.vars that are not in the manifest:",
    );
    for (const key of extraKeys) {
      console.warn(`  - ${key}`);
    }
  }

  if (invalidKeys.length > 0) {
    console.error("❌ Invalid environment entries:");
    for (const error of invalidKeys) {
      console.error(`  - ${error}`);
    }
  }

  if (missingKeys.length === 0 && invalidKeys.length === 0) {
    console.log("✅ .dev.vars contains all manifest keys.");
  } else {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Failed to validate .dev.vars", error);
  process.exitCode = 1;
});
