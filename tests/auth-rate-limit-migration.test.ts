// @vitest-environment node

import { readFileSync } from "node:fs";
import path from "node:path";
import initSqlJs, { type Database as SqlJsDatabase } from "sql.js";
import { describe, expect, it } from "vitest";

function queryRows(sqlite: SqlJsDatabase, query: string): unknown[][] {
  const statement = sqlite.prepare(query);
  try {
    const rows: unknown[][] = [];
    while (statement.step()) {
      rows.push(statement.get());
    }
    return rows;
  } finally {
    statement.free();
  }
}

describe("auth rate-limit migration", () => {
  it("drops malformed legacy state and deterministically deduplicates keys", async () => {
    const SQL = await initSqlJs({
      locateFile: (file) =>
        path.join(process.cwd(), "node_modules", "sql.js", "dist", file),
    });
    const sqlite = new SQL.Database();

    try {
      sqlite.exec(`
        CREATE TABLE rateLimit (
          id text PRIMARY KEY,
          key text,
          count integer,
          lastRequest integer
        );
        INSERT INTO rateLimit (id, key, count, lastRequest) VALUES
          ('duplicate-old', '198.51.100.1|/sign-in/email', 2, 100),
          ('duplicate-new', '198.51.100.1|/sign-in/email', 3, 200),
          ('valid-unique', '198.51.100.2|/sign-up/email', 1, 150),
          ('blank-id', '198.51.100.3|/sign-in/email', 1, 150),
          ('null-key', NULL, 1, 150),
          ('blank-key', '   ', 1, 150),
          ('null-count', '198.51.100.4|/sign-in/email', NULL, 150),
          ('zero-count', '198.51.100.5|/sign-in/email', 0, 150),
          ('null-time', '198.51.100.6|/sign-in/email', 1, NULL),
          ('zero-time', '198.51.100.7|/sign-in/email', 1, 0);
        UPDATE rateLimit SET id = '' WHERE id = 'blank-id';
      `);

      const migration = readFileSync(
        "drizzle/0037_auth_rate_limit_atomicity.sql",
        "utf8",
      ).replaceAll("--> statement-breakpoint", "");
      sqlite.exec(migration);

      const rows = queryRows(
        sqlite,
        `
        SELECT id, key, count, lastRequest
        FROM rateLimit
        ORDER BY key
      `,
      );
      expect(rows).toEqual([
        ["duplicate-new", "198.51.100.1|/sign-in/email", 3, 200],
        ["valid-unique", "198.51.100.2|/sign-up/email", 1, 150],
      ]);

      const columns = queryRows(sqlite, "PRAGMA table_info('rateLimit')");
      const notNullByName = new Map(
        columns.map((column) => [column[1], column[3]]),
      );
      expect(notNullByName.get("key")).toBe(1);
      expect(notNullByName.get("count")).toBe(1);
      expect(notNullByName.get("lastRequest")).toBe(1);

      expect(() =>
        sqlite.exec(`
          INSERT INTO rateLimit (id, key, count, lastRequest)
          VALUES ('duplicate-attempt', '198.51.100.1|/sign-in/email', 1, 300)
        `),
      ).toThrow(/UNIQUE constraint failed/);
      expect(() =>
        sqlite.exec(`
          INSERT INTO rateLimit (id, key, count, lastRequest)
          VALUES ('null-attempt', NULL, 1, 300)
        `),
      ).toThrow(/NOT NULL constraint failed/);
    } finally {
      sqlite.close();
    }
  });
});
