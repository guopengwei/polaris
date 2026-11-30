import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { verifyPassword } from "better-auth/crypto";
import initSqlJs, { type Database } from "sql.js";
import { expect, it, vi } from "vitest";
import admin from "~/lib/auth/admin-defaults.json";
import { cloneMigratedSqlite, migrationDigest } from "./utils/migrated-sqlite";
import { replayMigrations } from "./utils/migration-runner";
import { createTestContext } from "./utils/test-env";

const engine = initSqlJs();

function rows(db: Database, sql: string) {
  const statement = db.prepare(sql);
  try {
    const result: unknown[][] = [];
    while (statement.step()) result.push(statement.get());
    return result;
  } finally {
    statement.free();
  }
}

it("opens independent databases with the complete cold schema and a new admin credential", async () => {
  const SQL = await engine;
  const cold = new SQL.Database();
  const [left, right] = await Promise.all([
    createTestContext({ seed: false, maxBoundParameters: 50 }),
    createTestContext({ seed: false }),
  ]);
  try {
    await replayMigrations((sql) => cold.exec(sql));
    const schema =
      "SELECT type,name,tbl_name,sql FROM sqlite_master ORDER BY type,name";
    expect(rows(left.sqlite, schema)).toEqual(rows(cold, schema));
    expect(rows(right.sqlite, "PRAGMA foreign_keys")).toEqual([[1]]);
    const first = await left.db.query.account.findFirst();
    const second = await right.db.query.account.findFirst();
    expect(first).toMatchObject({
      userId: admin.id,
      accountId: admin.id,
      providerId: "credential",
      issuer: "local:credential",
      createdAt: expect.any(Date),
    });
    expect(
      await verifyPassword({
        hash: first?.password ?? "",
        password: admin.password,
      }),
    ).toBe(true);
    expect(first?.password).not.toBe(second?.password);
    expect(await left.db.query.user.findFirst()).toMatchObject({
      id: admin.id,
      role: "admin",
      email: admin.email,
    });
    expect(() =>
      left.env.DB.prepare("SELECT 1").bind(...Array(51).fill(1)),
    ).toThrow("too many SQL variables");
    await expect(left.env.DB.batch([])).rejects.toThrow("d1_batch_forbidden");
    left.sqlite.exec("CREATE TABLE context_marker(v TEXT)");
    await left.env.APP_KV.put("marker", "left");
    await left.env.R2.put("marker", "left");
    await left.queues.ai.send("left");
    left.metrics.writeDataPoint({ indexes: ["left"] });
    expect(await right.env.APP_KV.get("marker")).toBeNull();
    expect(await right.env.R2.get("marker")).toBeNull();
    expect(right.queues.ai.drain()).toEqual([]);
    expect(right.metrics.drain()).toEqual([]);
    expect(() => right.sqlite.exec("SELECT * FROM context_marker")).toThrow(
      "no such table",
    );
    left.sqlite.exec("DELETE FROM account");
    expect(await right.db.query.account.findFirst()).toMatchObject({
      userId: admin.id,
    });
  } finally {
    cold.close();
    left.dispose();
  }
  try {
    expect(rows(right.sqlite, "SELECT 1")).toEqual([[1]]);
    const next = await createTestContext();
    try {
      expect(() => next.sqlite.exec("SELECT * FROM context_marker")).toThrow(
        "no such table",
      );
      expect((await next.db.query.user.findMany()).length).toBeGreaterThan(1);
    } finally {
      next.dispose();
    }
  } finally {
    right.dispose();
  }
});

it("retries a failed image build and invalidates the cache when migration content changes", async () => {
  const SQL = await engine;
  const dir = await mkdtemp(join(tmpdir(), "polaris-clone-"));
  try {
    await mkdir(join(dir, "meta"));
    await writeFile(
      join(dir, "meta/_journal.json"),
      JSON.stringify({ entries: [{ idx: 0, tag: "0000_fixture" }] }),
    );
    const file = join(dir, "0000_fixture.sql");
    await writeFile(file, "CREATE TABLE first(v TEXT)");
    const fail = vi
      .spyOn(SQL.Database.prototype, "export")
      .mockImplementationOnce(() => {
        throw new Error("transient export failure");
      });
    try {
      await expect(cloneMigratedSqlite(SQL, dir)).rejects.toThrow(
        "transient export failure",
      );
      const a = await cloneMigratedSqlite(SQL, dir);
      const b = await cloneMigratedSqlite(SQL, dir);
      try {
        expect(fail).toHaveBeenCalledTimes(2);
        a.exec("DROP TABLE first");
        expect(() => b.exec("SELECT * FROM first")).not.toThrow();
      } finally {
        a.close();
        b.close();
      }
      await writeFile(file, "CREATE TABLE second(v TEXT)");
      const c = await cloneMigratedSqlite(SQL, dir);
      try {
        expect(() => c.exec("SELECT * FROM second")).not.toThrow();
        expect(fail).toHaveBeenCalledTimes(3);
      } finally {
        c.close();
      }
    } finally {
      fail.mockRestore();
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

it("keys snapshots by ordered filenames, original SQL, replay code, SQLite engine and sql.js version", () => {
  const f = [
    { name: "a", sql: "select 1" },
    { name: "b", sql: "select 2" },
  ];
  const runner = Buffer.from("runner");
  const engine = Buffer.from("engine");
  const key = migrationDigest(f, runner, engine, "1");
  for (const other of [
    migrationDigest([...f].reverse(), runner, engine, "1"),
    migrationDigest(
      [{ name: "renamed", sql: "select 1" }, f[1]!],
      runner,
      engine,
      "1",
    ),
    migrationDigest(
      [{ name: "a", sql: "select 3" }, f[1]!],
      runner,
      engine,
      "1",
    ),
    migrationDigest(f, Buffer.from("updated runner"), engine, "1"),
    migrationDigest(f, runner, Buffer.from("updated engine"), "1"),
    migrationDigest(f, runner, engine, "2"),
  ])
    expect(other).not.toBe(key);
});
