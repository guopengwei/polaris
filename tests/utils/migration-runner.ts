import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";

type Journal = { entries: { idx: number; tag: string }[] };

// The journal and SQL filenames must describe exactly the same replay.
export async function orderedMigrations(
  directory = join(process.cwd(), "drizzle"),
) {
  const journal: Journal = JSON.parse(
    await readFile(join(directory, "meta/_journal.json"), "utf8"),
  );
  const files = (await readdir(directory))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const ordered = journal.entries.map(({ idx, tag }, index) => {
    const file = `${tag}.sql`;
    if (idx !== index || file !== files[index])
      throw new Error(`Migration journal diverges at ${file}`);
    return file;
  });
  if (files.length !== ordered.length)
    throw new Error("Unjournaled SQL migrations");
  return ordered;
}

export type MigrationFile = { name: string; sql: string };

export async function loadMigrations(
  directory = join(process.cwd(), "drizzle"),
) {
  const names = await orderedMigrations(directory);
  const files: MigrationFile[] = [];
  for (const name of names) {
    files.push({ name, sql: await readFile(join(directory, name), "utf8") });
  }
  return files;
}

export async function replayMigrationFiles(
  execute: (sql: string) => Promise<unknown> | unknown,
  files: MigrationFile[],
) {
  await execute("PRAGMA foreign_keys = ON;");
  for (const { name, sql } of files) {
    try {
      await execute(sql);
    } catch (cause) {
      throw new Error(`Migration failed: ${name}`, { cause });
    }
  }
}

export async function replayMigrations(
  execute: (sql: string) => Promise<unknown> | unknown,
  directory = join(process.cwd(), "drizzle"),
) {
  await replayMigrationFiles(execute, await loadMigrations(directory));
}
