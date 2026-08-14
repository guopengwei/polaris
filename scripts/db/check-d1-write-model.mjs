#!/usr/bin/env node

import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const scanRoots = ["app", "workers", "scripts"];
const allowedExtensions = new Set([".ts", ".tsx", ".js", ".mjs"]);
const self = "scripts/db/check-d1-write-model.mjs";
const forbidden = [
  {
    label: "D1 batch",
    pattern: /\.batch\s*\(/gu,
  },
  { label: "Drizzle transaction", pattern: /\.transaction\s*\(/gu },
  {
    label: "manual SQL transaction control",
    pattern: /\b(?:BEGIN\s+TRANSACTION|COMMIT)\s*;/giu,
  },
];

async function collect(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await collect(path)));
    else if (allowedExtensions.has(extname(entry.name))) files.push(path);
  }
  return files;
}

const violations = [];
for (const scanRoot of scanRoots) {
  for (const file of await collect(join(root, scanRoot))) {
    const repositoryPath = relative(root, file);
    if (
      repositoryPath === self ||
      /(?:^|[/.-])seed(?:[/.-]|$)/u.test(repositoryPath)
    ) {
      continue;
    }
    const source = await readFile(file, "utf8");
    for (const rule of forbidden) {
      for (const match of source.matchAll(rule.pattern)) {
        const line = source.slice(0, match.index).split("\n").length;
        violations.push(`${repositoryPath}:${line}: ${rule.label}`);
      }
    }
  }
}

if (violations.length > 0) {
  console.error(
    `Forbidden D1 write primitives found:\n${violations.join("\n")}`,
  );
  process.exitCode = 1;
} else {
  console.log("D1 write-model check passed.");
}
