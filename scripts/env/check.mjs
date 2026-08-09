#!/usr/bin/env node

import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(dirname(__filename)));
const manifestPath = join(projectRoot, "config/env.manifest.json");
const examplePath = join(projectRoot, ".dev.vars.example");

export function parseArgs(argv) {
  const options = { varsFile: ".dev.vars" };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--") {
      if (index !== argv.length - 1) {
        throw new Error("Unexpected environment-check arguments after --");
      }
      break;
    }
    if (arg === "--vars-file") {
      const value = argv[index + 1]?.trim();
      if (!value) throw new Error("--vars-file requires a file path");
      options.varsFile = value;
      index += 1;
    } else if (arg.startsWith("--vars-file=")) {
      const value = arg.slice("--vars-file=".length).trim();
      if (!value) throw new Error("--vars-file requires a file path");
      options.varsFile = value;
    } else {
      throw new Error(`Unknown argument "${arg}"`);
    }
  }
  return options;
}

function parseEnv(content) {
  const result = new Map();
  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0 || line.startsWith("#")) continue;
    const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!match) continue;
    const [, key, rawValue] = match;
    let value = rawValue.trim();
    if (value.startsWith('"') || value.startsWith("'")) {
      const quote = value[0];
      if (value.endsWith(quote)) value = value.slice(1, -1);
    } else {
      const hashIndex = value.indexOf("#");
      if (hashIndex !== -1) value = value.slice(0, hashIndex).trim();
    }
    result.set(key, value);
  }
  return result;
}

async function loadManifest() {
  return JSON.parse(await readFile(manifestPath, "utf8"));
}

function buildManifestKeys(manifest) {
  return [
    ...(manifest.vars ?? []).map((entry) => entry.name),
    ...(manifest.secrets ?? []).map((entry) => entry.name),
  ];
}

async function main() {
  const { varsFile } = parseArgs(process.argv.slice(2));
  const varsPath = isAbsolute(varsFile)
    ? varsFile
    : join(projectRoot, varsFile);
  if (!existsSync(varsPath)) {
    console.error(
      `❌ Missing ${varsFile}. Copy ${examplePath} and fill in the required values.`,
    );
    process.exitCode = 1;
    return;
  }

  const manifestKeys = buildManifestKeys(await loadManifest());
  const values = parseEnv(await readFile(varsPath, "utf8"));
  const missingKeys = manifestKeys.filter(
    (key) => !values.has(key) || values.get(key) === "",
  );
  const extraKeys = [...values.keys()].filter(
    (key) => !manifestKeys.includes(key),
  );

  if (missingKeys.length > 0) {
    console.error("❌ Missing environment entries:");
    for (const key of missingKeys) console.error(`  - ${key}`);
  }
  if (extraKeys.length > 0) {
    console.warn(
      `⚠️  Extra keys found in ${varsFile} that are not in the manifest:`,
    );
    for (const key of extraKeys) console.warn(`  - ${key}`);
  }
  if (missingKeys.length === 0) {
    console.log(`✅ ${varsFile} contains all manifest keys.`);
  } else {
    process.exitCode = 1;
  }
}

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main().catch((error) => {
    console.error("Failed to validate environment file", error);
    process.exitCode = 1;
  });
}
