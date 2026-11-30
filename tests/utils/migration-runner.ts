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

export async function replayMigrations(
  execute: (sql: string) => Promise<unknown> | unknown,
  directory = join(process.cwd(), "drizzle"),
) {
  await execute("PRAGMA foreign_keys = ON;");
  for (const file of await orderedMigrations(directory)) {
    try {
      await execute(await readFile(join(directory, file), "utf8"));
    } catch (cause) {
      throw new Error(`Migration failed: ${file}`, { cause });
    }
  }
}
