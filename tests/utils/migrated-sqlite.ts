import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire, findPackageJSON } from "node:module";
import { join } from "node:path";
import type initSqlJs from "sql.js";
import {
  loadMigrations,
  type MigrationFile,
  replayMigrationFiles,
} from "./migration-runner";

type Sqlite = Awaited<ReturnType<typeof initSqlJs>>;
const require = createRequire(import.meta.url);
const sqlJsManifest = findPackageJSON("sql.js", import.meta.url);
if (!sqlJsManifest) throw new Error("Cannot locate the sql.js manifest");
const sqlJsVersion: string = require(sqlJsManifest).version;
let cached: { digest: string; bytes: Promise<Uint8Array> } | undefined;

export function migrationDigest(
  files: MigrationFile[],
  runner: Buffer,
  engine: Buffer,
  version: string,
) {
  const hash = createHash("sha256");
  for (const part of [
    version,
    runner,
    engine,
    ...files.flatMap(({ name, sql }) => [name, sql]),
  ]) {
    hash
      .update(String(Buffer.byteLength(part)))
      .update(":")
      .update(part);
  }
  return hash.digest("hex");
}

async function exportMigratedDatabase(SQL: Sqlite, files: MigrationFile[]) {
  const database = new SQL.Database();
  try {
    await replayMigrationFiles((sql) => database.exec(sql), files);
    return database.export();
  } finally {
    database.close();
  }
}

export async function cloneMigratedSqlite(
  SQL: Sqlite,
  directory = join(process.cwd(), "drizzle"),
) {
  const [files, runner, engine] = await Promise.all([
    loadMigrations(directory),
    readFile(join(process.cwd(), "tests/utils/migration-runner.ts")),
    readFile(require.resolve("sql.js/dist/sql-wasm.wasm")),
  ]);
  const digest = migrationDigest(files, runner, engine, sqlJsVersion);
  if (cached?.digest !== digest) {
    const bytes = exportMigratedDatabase(SQL, files);
    cached = { digest, bytes };
    bytes.catch(() => {
      if (cached?.bytes === bytes) cached = undefined;
    });
  }
  // sql.js export resets connection PRAGMAs. Each caller owns its own connection
  // and byte array; the shared migration image is never returned or mutated.
  const database = new SQL.Database((await cached.bytes).slice());
  database.exec("PRAGMA foreign_keys = ON;");
  return database;
}
