#!/usr/bin/env node

import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

/**
 * Generates `.dev.vars.example` from `config/env.manifest.json`.
 * Keeps comments/comments consistent and ensures new keys are surfaced.
 */

const __filename = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(dirname(__filename)));
const manifestPath = join(projectRoot, "config/env.manifest.json");
const examplePath = join(projectRoot, ".dev.vars.example");

function toPlaceholder(name) {
  return `replace-with-${name.toLowerCase().replace(/_/g, "-")}`;
}

async function loadManifest() {
  const raw = await readFile(manifestPath, "utf8");
  return JSON.parse(raw);
}

function renderSectionHeader(title) {
  return [`# ${title}`];
}

function renderVars(entries = []) {
  if (entries.length === 0) {
    return [];
  }
  const lines = [];
  lines.push(...renderSectionHeader("Non-secret configuration"));
  for (const entry of entries) {
    const value =
      entry.default !== undefined ? entry.default : toPlaceholder(entry.name);
    if (entry.description) {
      lines.push(`# ${entry.description}`);
    }
    lines.push(`${entry.name}="${value}"`);
    lines.push("");
  }
  // Remove trailing blank line
  if (lines.at(-1) === "") {
    lines.pop();
  }
  return lines;
}

function renderSecrets(entries = []) {
  if (entries.length === 0) {
    return [];
  }
  const lines = [];
  lines.push(
    ...renderSectionHeader(
      "Secrets – never commit real credentials to source control.",
    ),
  );
  for (const entry of entries) {
    if (entry.description) {
      lines.push(`# ${entry.description}`);
    }
    lines.push(`${entry.name}="${toPlaceholder(entry.name)}"`);
    lines.push("");
  }
  if (lines.at(-1) === "") {
    lines.pop();
  }
  return lines;
}

async function main() {
  const manifest = await loadManifest();

  const lines = [
    "# Polaris local development variables",
    "# Generated via `pnpm env:generate` from config/env.manifest.json.",
    "# Copy to \".dev.vars\" and update the placeholder values.",
    "",
  ];

  const varsSection = renderVars(manifest.vars);
  if (varsSection.length > 0) {
    lines.push(...varsSection, "");
  }

  const secretsSection = renderSecrets(manifest.secrets);
  if (secretsSection.length > 0) {
    lines.push(...secretsSection, "");
  }

  // Remove trailing blank line if present.
  if (lines.at(-1) === "") {
    lines.pop();
  }

  await writeFile(examplePath, `${lines.join("\n")}\n`, "utf8");
  console.log(`✅ Wrote ${examplePath}`);
}

main().catch((error) => {
  console.error("Failed to generate .dev.vars.example", error);
  process.exitCode = 1;
});
