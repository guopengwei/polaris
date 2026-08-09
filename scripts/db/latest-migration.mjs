#!/usr/bin/env node

import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(dirname(dirname(fileURLToPath(import.meta.url))));
const journalPath = join(projectRoot, "drizzle/meta/_journal.json");
const journal = JSON.parse(readFileSync(journalPath, "utf8"));
const entries = Array.isArray(journal.entries) ? journal.entries : [];
const latest = entries.at(-1);
if (!latest || typeof latest.tag !== "string") {
  throw new Error("Drizzle migration journal has no current entry");
}
const migrationPath = join(projectRoot, "drizzle", `${latest.tag}.sql`);
if (!existsSync(migrationPath)) {
  throw new Error(
    `Latest journal entry has no SQL file: drizzle/${latest.tag}.sql`,
  );
}
console.log(`drizzle/${latest.tag}.sql`);
