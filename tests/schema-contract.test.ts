// @vitest-environment node
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import {
  checkReport,
  immutableMigrationDigest,
  inspectSchema,
} from "../scripts/db/check-schema-parity.mjs";

it("checks migration history, Drizzle structure and all SQL trigger definitions", () => {
  const report = JSON.parse(
    execFileSync(process.execPath, ["scripts/db/check-schema-parity.mjs"], {
      encoding: "utf8",
    }),
  );
  expect(report.declaredTables).toBe(130);
  expect(report.migratedTables).toBe(130);
  expect(report.differences).toHaveLength(6);
  expect(report.triggers).toHaveLength(75);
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

it("detects changes to the SQL, snapshot and journal of released migration 0099", () => {
  const root = mkdtempSync(join(tmpdir(), "polaris-migration-hash-"));
  try {
    mkdirSync(join(root, "drizzle/meta"), { recursive: true });
    mkdirSync(join(root, "app/lib/database"), { recursive: true });
    const inputs = [
      ["drizzle/0099_released.sql", "UPDATE history SET status=1"],
      ["drizzle/meta/0099_snapshot.json", "{}"],
      [
        "drizzle/meta/_journal.json",
        '{"entries":[{"idx":99,"tag":"0099_released"}]}',
      ],
      ["app/lib/database/seed.sql", ""],
    ] as const;
    for (const [path, contents] of inputs)
      writeFileSync(join(root, path), contents);
    const original = immutableMigrationDigest(root);
    for (const [path, contents] of inputs.slice(0, 3)) {
      writeFileSync(
        join(root, path),
        path.endsWith("_journal.json")
          ? contents.replace("released", "replaced")
          : path.endsWith(".sql")
            ? contents.replace("status=1", "status=2")
            : contents + "\n",
      );
      expect(immutableMigrationDigest(root)).not.toBe(original);
      writeFileSync(join(root, path), contents);
    }
    writeFileSync(join(root, "drizzle/0100_pending.sql"), "SELECT 2");
    expect(immutableMigrationDigest(root)).toBe(original);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
