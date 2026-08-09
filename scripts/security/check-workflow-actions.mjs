#!/usr/bin/env node

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const projectRoot = process.cwd();
const fullCommitShaPattern = /^[0-9a-f]{40}$/u;
const dockerDigestPattern = /^docker:\/\/.+@sha256:[0-9a-f]{64}$/u;

function listYamlFiles(directory, actionFilesOnly = false) {
  const files = [];
  let entries;
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch (error) {
    if (error && typeof error === "object" && error.code === "ENOENT") {
      return files;
    }
    throw error;
  }
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...listYamlFiles(path, actionFilesOnly));
      continue;
    }
    if (!/\.ya?ml$/u.test(entry.name)) continue;
    if (actionFilesOnly && !/^action\.ya?ml$/u.test(entry.name)) continue;
    files.push(path);
  }
  return files;
}

function stripYamlComment(value) {
  let singleQuoted = false;
  let doubleQuoted = false;
  let escaped = false;
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if (doubleQuoted && escaped) {
      escaped = false;
      continue;
    }
    if (doubleQuoted && character === "\\") {
      escaped = true;
      continue;
    }
    if (!doubleQuoted && character === "'") {
      singleQuoted = !singleQuoted;
      continue;
    }
    if (!singleQuoted && character === '"') {
      doubleQuoted = !doubleQuoted;
      continue;
    }
    if (!singleQuoted && !doubleQuoted && character === "#") {
      return value.slice(0, index).trim();
    }
  }
  return value.trim();
}

function parseUsesValue(line) {
  const match = line.match(/^\s*(?:-\s*)?uses\s*:\s*(.*?)\s*$/u);
  if (!match) return null;
  let value = stripYamlComment(match[1] ?? "");
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

function validateUses(value) {
  if (!value) return "empty uses value";
  if (value.startsWith("./")) return null;
  if (value.startsWith("docker://")) {
    return dockerDigestPattern.test(value)
      ? null
      : "Docker actions must use an immutable sha256 digest";
  }
  const separator = value.lastIndexOf("@");
  if (separator <= 0) {
    return "external action is missing an immutable reference";
  }
  const action = value.slice(0, separator);
  const reference = value.slice(separator + 1);
  if (!action.includes("/")) {
    return "external action must identify an owner and repository";
  }
  if (!fullCommitShaPattern.test(reference)) {
    return "external action must use a full 40-character commit SHA";
  }
  return null;
}

export function findPinningFailures(files) {
  const failures = [];
  for (const file of files) {
    for (const [index, line] of file.content.split(/\r?\n/u).entries()) {
      const uses = parseUsesValue(line);
      if (uses === null) continue;
      const reason = validateUses(uses);
      if (reason) {
        failures.push(
          `${file.path}:${index + 1}: ${uses || "<empty>"} (${reason})`,
        );
      }
    }
  }
  return failures;
}

export function loadActionFiles() {
  const paths = [
    ...listYamlFiles(join(projectRoot, ".github/workflows")),
    ...listYamlFiles(join(projectRoot, ".github/actions"), true),
  ];
  return paths.map((path) => {
    if (!statSync(path).isFile()) {
      throw new Error(`Expected action definition file: ${path}`);
    }
    return {
      path: relative(projectRoot, path),
      content: readFileSync(path, "utf8"),
    };
  });
}

function main() {
  const failures = findPinningFailures(loadActionFiles());
  if (failures.length > 0) {
    console.error(
      [
        "GitHub Actions must use immutable commit SHAs or Docker digests:",
        ...failures.map((failure) => `- ${failure}`),
      ].join("\n"),
    );
    process.exitCode = 1;
  } else {
    console.log(
      "All external GitHub Actions and Docker actions use immutable references.",
    );
  }
}

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main();
}
