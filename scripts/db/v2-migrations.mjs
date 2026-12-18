import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";
import { pathToFileURL } from "node:url";

import { databaseId } from "../v2/database.mjs";

import { resourceTarget } from "../v2/resource-target.mjs";

const dir = new URL("../../drizzle/v2/", import.meta.url);

export function v2Journal(
  entries = JSON.parse(
    readFileSync(new URL("meta/_journal.json", dir), "utf8"),
  ).entries,
) {
  const names = readdirSync(dir)
    .filter((file) => file.endsWith(".sql"))
    .sort();
  if (
    names[0] !== "0000_init.sql" ||
    entries.length !== names.length ||
    entries.some(
      ({ idx, tag }, i) =>
        idx !== i ||
        names[i] !== `${tag}.sql` ||
        !tag.startsWith(`${String(i).padStart(4, "0")}_`),
    )
  )
    throw new Error("v2 migration journal mismatch");
  return names;
}

// Include every application definition. Ignore SQLite auto-indexes and
// the local runtime's metadata. Triggers on metadata still require review.
export const schemaQuery = `SELECT type,name,sql FROM sqlite_schema
 WHERE sql IS NOT NULL AND name NOT GLOB 'sqlite_*'
 AND NOT (type='table' AND (name GLOB '_cf_*' OR name='d1_migrations'))
 ORDER BY type,name`;

export function pendingV2(id, history, schema, environment = "development") {
  if (
    id !== databaseId(environment, process.env, environment !== "development")
  )
    throw new Error("v2 database identity mismatch");
  const files = v2Journal();
  const db = new DatabaseSync(":memory:");
  try {
    if (history.some((name, i) => files[i] !== name))
      throw new Error("v2 history mismatch");
    // Remote D1 imports the file intact. Local Wrangler splits it first,
    // removing trigger comments. Compare exact SQL for each execution path.
    const { unstable_splitSqlQuery } = createRequire(import.meta.url)(
      "wrangler",
    );
    for (let i = 0; i <= files.length; i++) {
      if (i === history.length) {
        const expected = db.prepare(schemaQuery).all();
        if (
          expected.length !== schema.length ||
          expected.some(
            ({ type, name, sql }, j) =>
              schema[j]?.type !== type ||
              schema[j]?.name !== name ||
              schema[j]?.sql !== sql,
          )
        )
          throw new Error("v2 history/schema mismatch");
      }
      if (i < files.length) {
        const sql = readFileSync(new URL(files[i], dir), "utf8");
        if (environment === "development") {
          for (const statement of unstable_splitSqlQuery(sql))
            db.exec(statement);
        } else db.exec(sql);
      }
    }
    if (db.prepare("PRAGMA foreign_key_check").get())
      throw new Error("v2 foreign key violation");
    return files.slice(history.length);
  } finally {
    db.close();
  }
}

function d1(args, connection) {
  return execFileSync(
    "pnpm",
    ["exec", "wrangler", "d1", ...args, ...connection],
    {
      encoding: "utf8",
      maxBuffer: 8 * 1024 * 1024,
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
}
export function migrateV2(argv, run = d1) {
  const { environment, connection } = resourceTarget(argv);
  const dbId = databaseId(environment);
  function query(sql) {
    const [result] = JSON.parse(
      run(["execute", "DB", "--json", "--command", sql], connection),
    );
    if (result?.success !== true) throw new Error("v2 preflight failed");
    return result.results;
  }
  function preflight() {
    const tracked = query(
      "SELECT 1 FROM sqlite_schema WHERE type='table' AND name='d1_migrations'",
    );
    const history = tracked.length
      ? query("SELECT name FROM d1_migrations ORDER BY id").map(
          (row) => row.name,
        )
      : [];
    const pending = pendingV2(dbId, history, query(schemaQuery), environment);
    if (
      history.length &&
      query("SELECT version FROM care_space_identity")[0]?.version !==
        "polaris-v2"
    )
      throw new Error("v2 database marker mismatch");
    return pending;
  }
  if (preflight().length) {
    run(["migrations", "apply", "DB"], connection);
    if (preflight().length) throw new Error("incomplete v2 replay");
  }
  console.log(environment, "v2 database verified", v2Journal());
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  migrateV2(process.argv.slice(2));
