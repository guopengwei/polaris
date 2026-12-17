// @vitest-environment node
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import {
  inventory,
  repositoryMigrations,
} from "../scripts/release/cutover.mjs";

const files = repositoryMigrations();
const historical = "0072_mtb_replacement_cohorts.sql";
const targets = [
  ["staging", "2026-09-07 08:07:14"],
  ["production", "2026-09-07 08:07:16"],
] as const;

function ledger(timestamp: string, withHistory = true) {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE d1_migrations (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, applied_at TEXT NOT NULL
  )`);
  const log = db.prepare(
    "INSERT INTO d1_migrations(name, applied_at) VALUES (?, ?)",
  );
  function apply(name: string) {
    const dir = name === historical ? "tests/fixtures" : "drizzle";
    db.exec(readFileSync(`${dir}/${name}`, "utf8"));
    log.run(name, name === historical ? timestamp : "fixture");
  }
  for (const name of files.slice(0, 101)) {
    if (withHistory && name === files[72]) apply(historical);
    apply(name);
  }
  function run(args: string[], write = false) {
    if (write || !args.includes("--command"))
      throw new Error("unexpected_write");
    const sql = args[args.indexOf("--command") + 1] ?? "";
    expect(sql).toMatch(/^SELECT /);
    return JSON.stringify([{ success: true, results: db.prepare(sql).all() }]);
  }
  return { db, run, apply };
}

it.each(targets)(
  "checks the recorded %s installation and returns the exact suffix after every migration",
  (target, timestamp) => {
    const { db, run, apply } = ledger(timestamp);
    try {
      const current = inventory(target, run);
      expect(current.pending()).toEqual(files.slice(101));
      for (const [i, name] of files.slice(101).entries()) {
        apply(name);
        expect(current.pending()).toEqual(files.slice(102 + i));
      }
      expect(db.prepare("PRAGMA foreign_key_check").all()).toEqual([]);
      expect(
        db.prepare("SELECT name FROM d1_migrations WHERE id=73").get(),
      ).toEqual({ name: historical });
    } finally {
      db.close();
    }
  },
);

it("keeps the canonical journal valid without the historical schema", () => {
  const { db, run } = ledger("", false);
  try {
    expect(inventory("staging", run).pending()).toEqual(files.slice(101));
  } finally {
    db.close();
  }
});

it("rejects a different target, unknown history, missing marker and schema drift", () => {
  const { db, run } = ledger(targets[0][1]);
  try {
    expect(() => inventory("production", run).pending()).toThrow(
      "cutover_history_mismatch",
    );
    const current = inventory("staging", run);
    for (const change of [
      "UPDATE d1_migrations SET applied_at='later' WHERE id=73",
      "DELETE FROM d1_migrations WHERE id=73",
      "UPDATE d1_migrations SET id=1000 WHERE id=73",
      "UPDATE d1_migrations SET name='unknown.sql' WHERE id=73",
      "DELETE FROM d1_migrations WHERE id=74",
      "INSERT INTO d1_migrations(name, applied_at) SELECT name, applied_at FROM d1_migrations WHERE id=73",
      "DROP INDEX mtb_replacement_cohort_status_idx",
      "ALTER TABLE mtb_replacement_entries ADD unexpected TEXT",
      "ALTER TABLE case_refresh_items DROP COLUMN requested_language",
      "CREATE TABLE mtb_replacement_unknown (id TEXT)",
      "INSERT INTO d1_migrations(name,applied_at) VALUES ('0101_case_work_recovery.sql','fixture')",
    ]) {
      db.exec("SAVEPOINT test_change");
      db.exec(change);
      expect(() => current.pending(), change).toThrow(
        "cutover_history_mismatch",
      );
      db.exec("ROLLBACK TO test_change; RELEASE test_change");
    }
    expect(current.pending()).toEqual(files.slice(101));
  } finally {
    db.close();
  }
});
