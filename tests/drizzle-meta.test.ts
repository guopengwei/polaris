import { existsSync, readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

type DrizzleJournal = {
  entries: Array<{
    idx: number;
    tag: string;
  }>;
};

describe("drizzle metadata", () => {
  it("tracks every checked-in SQL migration in the journal", () => {
    const journal = JSON.parse(
      readFileSync("drizzle/meta/_journal.json", "utf8"),
    ) as DrizzleJournal;
    const sqlMigrations = readdirSync("drizzle")
      .filter((file) => file.endsWith(".sql"))
      .map((file) => file.replace(/\.sql$/, ""))
      .sort();

    expect(journal.entries.map((entry) => entry.tag)).toEqual(sqlMigrations);
    expect(journal.entries.map((entry) => entry.idx)).toEqual(
      sqlMigrations.map((_, index) => index),
    );
  });

  it("keeps the latest snapshot aligned with the latest migration tag", () => {
    const journal = JSON.parse(
      readFileSync("drizzle/meta/_journal.json", "utf8"),
    ) as DrizzleJournal;
    const latestTag = journal.entries.at(-1)?.tag;

    expect(latestTag).toBeDefined();
    expect(
      existsSync(`drizzle/meta/${latestTag?.slice(0, 4)}_snapshot.json`),
    ).toBe(true);
  });
});
