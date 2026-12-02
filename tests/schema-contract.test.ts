// @vitest-environment node
import { execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import {
  checkReport,
  inspectSchema,
} from "../scripts/db/check-schema-parity.mjs";

it("checks migration history, Drizzle structure and all SQL trigger definitions", () => {
  const report = JSON.parse(
    execFileSync(process.execPath, ["scripts/db/check-schema-parity.mjs"], {
      encoding: "utf8",
    }),
  );
  expect(report.declaredTables).toBe(129);
  expect(report.migratedTables).toBe(129);
  expect(report.differences).toHaveLength(6);
  expect(report.triggers).toHaveLength(56);
  expect(checkReport({ ...report, triggerDigest: "different" })).toContain(
    "triggerDigest",
  );
});
it("distinguishes changes to defaults, partial indexes and delete actions", () => {
  function table(defaultValue: number, predicate: string, onDelete: string) {
    const database = new DatabaseSync(":memory:");
    try {
      database.exec(`CREATE TABLE parent(id TEXT PRIMARY KEY);
        CREATE TABLE child(id TEXT PRIMARY KEY, ref TEXT REFERENCES parent(id) ON DELETE ${onDelete}, active INTEGER DEFAULT ${defaultValue});
        CREATE UNIQUE INDEX by_ref ON child(ref DESC) WHERE ${predicate};`);
      const child = inspectSchema(database).child;
      if (!child) throw new Error("Missing fixture table");
      return child;
    } finally {
      database.close();
    }
  }
  const baseline = table(1, "active=1", "CASCADE");
  expect(table(0, "active=1", "CASCADE").columns).not.toEqual(baseline.columns);
  expect(table(1, "active=0", "CASCADE").indexes).not.toEqual(baseline.indexes);
  expect(table(1, "active=1", "SET NULL").foreignKeys).not.toEqual(
    baseline.foreignKeys,
  );
});
