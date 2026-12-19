#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  generateSQLiteDrizzleJson,
  generateSQLiteMigration,
} from "drizzle-kit/api";
import { tsImport } from "tsx/esm/api";

const root = resolve(fileURLToPath(new URL("../../", import.meta.url)));
const quote = (name) => `"${name.replaceAll('"', '""')}"`;
const digest = (value) => createHash("sha256").update(value).digest("hex");

function sqlTokens(sql) {
  // Preserve literal case and spacing, normalize identifiers and SQL keywords.
  return (
    (sql ?? "")
      .match(/'(?:''|[^'])*'|"(?:[^"]|"")*"|`[^`]*`|\[[^\]]*\]|[\w.]+|[^\s]/gu)
      ?.map((token) =>
        token.startsWith("'")
          ? token
          : token.replace(/^[`"[]|[`"\]]$/gu, "").toLowerCase(),
      ) ?? []
  );
}
function localExpression(tokens, table) {
  return tokens
    .filter(
      (token, index) =>
        !(
          (token === table && tokens[index + 1] === ".") ||
          (token === "." && tokens[index - 1] === table)
        ),
    )
    .join(" ");
}
function normalizeDefault(value) {
  if (value === null) return null;
  const tokens = sqlTokens(value);
  while (tokens[0] === "(" && tokens.at(-1) === ")") {
    let depth = 0;
    if (
      tokens.slice(0, -1).some((token) => {
        if (token === "(") depth++;
        if (token === ")") depth--;
        return depth === 0;
      })
    )
      break;
    tokens.pop();
    tokens.shift();
  }
  const expression = tokens.join(" ");
  if (expression === "false") return "0";
  if (expression === "true") return "1";
  return expression;
}
function checkConstraints(sql, table) {
  const tokens = sqlTokens(sql);
  const checks = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    if (tokens[i] !== "check" || tokens[i + 1] !== "(") continue;
    let depth = 0;
    const start = i + 1;
    for (i = start; i < tokens.length; i++) {
      if (tokens[i] === "(") depth++;
      if (tokens[i] === ")" && --depth === 0) break;
    }
    checks.push(localExpression(tokens.slice(start + 1, i), table));
  }
  return checks.sort();
}
const stableSort = (values) =>
  values.sort((a, b) =>
    JSON.stringify(a).localeCompare(JSON.stringify(b), "en"),
  );
function inspectTable(db, { name, sql }) {
  const pragma = (operation, object = name) =>
    db.prepare(`PRAGMA ${operation}(${quote(object)})`).all();
  const columns = Object.fromEntries(
    pragma("table_xinfo")
      .map((c) => [
        c.name,
        {
          type: c.type.toUpperCase(),
          required: c.notnull,
          primary: c.pk,
          default: normalizeDefault(c.dflt_value),
          hidden: c.hidden,
        },
      ])
      .sort(([a], [b]) => a.localeCompare(b, "en")),
  );
  const indexes = {};
  for (const i of pragma("index_list").sort((a, b) =>
    a.name.localeCompare(b.name, "en"),
  )) {
    const tokens = sqlTokens(
      db.prepare("SELECT sql FROM sqlite_master WHERE name=?").get(i.name)?.sql,
    );
    const key = pragma("index_xinfo", i.name)
      .filter((c) => c.key)
      .map((c) => [c.name, c.desc, c.coll]);
    const where = tokens.indexOf("where");
    const expression = key.some(([column]) => column === null)
      ? localExpression(tokens.slice(tokens.indexOf("(")), name)
      : null;
    // SQLite names inline UNIQUE/PRIMARY indexes according to declaration order.
    const id = i.origin === "c" ? i.name : `${i.origin}:${JSON.stringify(key)}`;
    indexes[id] = {
      unique: i.unique,
      key,
      where: where < 0 ? null : localExpression(tokens.slice(where + 1), name),
      expression,
    };
  }
  const fks = new Map();
  for (const f of pragma("foreign_key_list")) {
    if (!fks.has(f.id))
      fks.set(f.id, {
        table: f.table,
        onDelete: f.on_delete,
        onUpdate: f.on_update,
        match: f.match,
        columns: [],
      });
    fks.get(f.id).columns[f.seq] = [f.from, f.to];
  }
  return {
    columns,
    indexes,
    foreignKeys: stableSort([...fks.values()]),
    checks: checkConstraints(sql, name),
  };
}

export function inspectSchema(db) {
  const masters = db
    .prepare(
      "SELECT name,sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
    )
    .all();
  /** @type {Record<string, ReturnType<typeof inspectTable>>} */
  const tables = {};
  for (const table of masters) tables[table.name] = inspectTable(db, table);
  return tables;
}

function differences(actual, declared) {
  const differences = [];
  for (const table of [
    ...new Set([...Object.keys(actual), ...Object.keys(declared)]),
  ].sort()) {
    if (!actual[table] || !declared[table]) {
      differences.push({
        table,
        kind: "table",
        actual: !!actual[table],
        declared: !!declared[table],
      });
      continue;
    }
    for (const kind of ["columns", "indexes"]) {
      const left = actual[table][kind];
      const right = declared[table][kind];
      for (const name of [
        ...new Set([...Object.keys(left), ...Object.keys(right)]),
      ].sort()) {
        if (JSON.stringify(left[name]) !== JSON.stringify(right[name]))
          differences.push({
            table,
            kind,
            name,
            actual: left[name] ?? null,
            declared: right[name] ?? null,
          });
      }
    }
    for (const kind of ["foreignKeys", "checks"]) {
      if (
        JSON.stringify(actual[table][kind]) !==
        JSON.stringify(declared[table][kind])
      )
        differences.push({
          table,
          kind,
          actual: actual[table][kind],
          declared: declared[table][kind],
        });
    }
  }
  return differences;
}

// Published watermark: direct production run 50015432565, revision 10c34f6.
const lastReleasedMigration = 109;

export function immutableMigrationDigest(directory) {
  const historic = ["drizzle", "drizzle/meta"].flatMap((dir) =>
    readdirSync(join(directory, dir))
      .filter(
        (name) =>
          /^\d{4}_.+\.(?:sql|json)$/u.test(name) &&
          Number(name.slice(0, 4)) <= lastReleasedMigration,
      )
      .sort()
      .map((name) => `${dir}/${name}`),
  );
  const journal = JSON.parse(
    readFileSync(join(directory, "drizzle/meta/_journal.json"), "utf8"),
  );
  const historicalInputs = [...historic, "app/lib/database/seed.sql"].map(
    (path) => [path, digest(readFileSync(join(directory, path)))],
  );
  historicalInputs.push([
    `journal entries through ${String(lastReleasedMigration).padStart(4, "0")}`,
    digest(
      JSON.stringify(
        journal.entries.filter((entry) => entry.idx <= lastReleasedMigration),
      ),
    ),
  ]);
  return digest(JSON.stringify(historicalInputs));
}

export async function parityReport() {
  const { replayMigrations } = await tsImport(
    "../../tests/utils/migration-runner.ts",
    import.meta.url,
  );
  const schema = await tsImport(
    "../../app/lib/database/schema.ts",
    import.meta.url,
  );
  const declarations = await generateSQLiteDrizzleJson(schema);
  const ddl = await generateSQLiteMigration(
    await generateSQLiteDrizzleJson({}),
    declarations,
  );
  const actual = new DatabaseSync(":memory:");
  const expected = new DatabaseSync(":memory:");
  try {
    await replayMigrations((sql) => actual.exec(sql), join(root, "drizzle"));
    for (const statement of ddl) expected.exec(statement);
    const migrated = inspectSchema(actual);
    const declared = inspectSchema(expected);
    const triggers = actual
      .prepare(
        "SELECT name, sql FROM sqlite_master WHERE type='trigger' ORDER BY name",
      )
      .all()
      .map(({ name, sql }) => ({
        name,
        hash: digest(sqlTokens(sql).join(" ")),
      }));
    actual.exec(readFileSync(join(root, "app/lib/database/seed.sql"), "utf8"));
    const integrity = actual.prepare("PRAGMA integrity_check").all();
    const foreignKeyViolations = actual
      .prepare("PRAGMA foreign_key_check")
      .all();
    const drift = differences(migrated, declared);
    return {
      triggerDigest: digest(JSON.stringify(triggers)),
      driftDigest: digest(JSON.stringify(drift)),
      migratedTables: Object.keys(migrated).length,
      declaredTables: Object.keys(declared).length,
      migrationDigest: immutableMigrationDigest(root),
      migratedDigest: digest(JSON.stringify(migrated)),
      declaredDigest: digest(JSON.stringify(declared)),
      triggers,
      integrity,
      foreignKeyViolations,
      differences: drift,
    };
  } finally {
    actual.close();
    expected.close();
  }
}

// Reviewed local replay through 0117. The 0114 partial JSON expression index is
// SQL-owned because the Drizzle DDL serializer cannot represent this expression.
const baseline = {
  migrationDigest:
    "c9e64e9880c1f9210ae13de3b5a80dfa11b45705229977d23803463c27cb1f39",
  migratedDigest:
    "e1c2355456b8cfed334eeef2c93b47689ca8ca96c7e42979cc56f77d7208a8c8",
  declaredDigest:
    "eb5250d23431b50a0e8882ec78be4c6f3aa8a2ffcda38452b1c4ceed713e5096",
  driftDigest:
    "183f59690d7c4e9a1d7e6d9a5be27b7ad61355996fd32e341eb768f486696842",
  triggerDigest:
    "14ab01ac9c1a5fe274bba2996dbf8a9fbd397d5b01f7120cb1ac1c008e14bc16",
};

export function checkReport(report) {
  const changed = Object.keys(baseline).filter(
    (key) => report[key] !== baseline[key],
  );
  if (report.foreignKeyViolations.length) changed.push("foreign_key_check");
  if (
    report.integrity.length !== 1 ||
    report.integrity[0].integrity_check !== "ok"
  )
    changed.push("integrity_check");
  return changed;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const report = await parityReport();
  console.log(JSON.stringify(report, null, 2));
  const changed = checkReport(report);
  if (changed.length) {
    console.error(`Schema contract changed: ${changed.join(", ")}`);
    process.exitCode = 1;
  }
}
