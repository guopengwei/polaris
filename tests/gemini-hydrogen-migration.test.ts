// @vitest-environment node

import { readFileSync } from "node:fs";
import path from "node:path";
import initSqlJs, { type Database } from "sql.js";
import { expect, it } from "vitest";

function queryRows(db: Database, sql: string): unknown[][] {
  const statement = db.prepare(sql);
  try {
    const rows: unknown[][] = [];
    while (statement.step()) rows.push(statement.get());
    return rows;
  } finally {
    statement.free();
  }
}

it("changes the report default while retaining provenance, children and triggers", async () => {
  const SQL = await initSqlJs({
    locateFile: (file) =>
      path.join(process.cwd(), "node_modules", "sql.js", "dist", file),
  });
  const db = new SQL.Database();
  try {
    const snapshot = JSON.parse(
      readFileSync("drizzle/meta/0093_snapshot.json", "utf8"),
    );
    const oldModel = snapshot.tables.deep_search_reports.columns.model.default;
    db.exec(`
      PRAGMA foreign_keys = ON;
      CREATE TABLE deep_search_reports (
        id TEXT PRIMARY KEY, model TEXT NOT NULL DEFAULT ${oldModel}
      );
      CREATE TABLE children (
        report_id TEXT REFERENCES deep_search_reports(id) ON DELETE CASCADE
      );
      CREATE TRIGGER guard_child BEFORE INSERT ON children
      WHEN NOT EXISTS (SELECT 1 FROM deep_search_reports WHERE id=NEW.report_id)
      BEGIN SELECT RAISE(ABORT, 'missing report'); END;
      INSERT INTO deep_search_reports(id) VALUES ('old');
      INSERT INTO children VALUES ('old');
      BEGIN;
    `);
    db.exec(
      readFileSync(
        "drizzle/0094_update_gemini_models_to_gemini_4_hydrogen.sql",
        "utf8",
      ),
    );
    db.exec("COMMIT; INSERT INTO deep_search_reports(id) VALUES ('new');");
    expect(
      queryRows(db, "SELECT model FROM deep_search_reports WHERE id='old'"),
    ).toEqual([[oldModel.slice(1, -1)]]);
    expect(
      queryRows(db, "SELECT model FROM deep_search_reports WHERE id='new'"),
    ).toEqual([["gemini-4-hydrogen"]]);
    expect(queryRows(db, "SELECT * FROM children")).toEqual([["old"]]);
    expect(queryRows(db, "PRAGMA foreign_key_check")).toEqual([]);
    expect(() => db.exec("INSERT INTO children VALUES ('missing')")).toThrow(
      "missing report",
    );
  } finally {
    db.close();
  }
});
