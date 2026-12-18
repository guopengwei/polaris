import { sha256 } from "./manifest.mjs";

// Two installations received this SQL before the canonical 0072. It lives
// outside drizzle/ so Wrangler can never apply it to a new database.
const cohortMigration = "0072_mtb_replacement_cohorts.sql";
const installations = {
  staging: {
    appliedAt: "2026-09-07 08:07:14",
    database:
      "sha256:d20483587b5c2cbeb9701e55737ae53ed17798967898fc7f47d58c7f271fe62f",
  },
  production: {
    appliedAt: "2026-09-07 08:07:16",
    database:
      "sha256:26252e9aba346153365ddd3b010beabc489b6e157bbc9fbaad46f1a627d0ae8c",
  },
};

// tests/release-migration-history.test.ts reproduces both exact DDL digests
// from the archived file. 0101 adds two columns to case_refresh_items.
const through0100 =
  "sha256:696476ade879f9c8e5132021ffe7c2fbefddc6a72fec59c302dbc647202aaba6";
const after0101 =
  "sha256:50bd59afe6d4e46435dec14aa9f58620a8d855cf91be2910101acb10202fda3b";
const footprint = `SELECT type, name, sql FROM sqlite_schema
WHERE sql IS NOT NULL AND (tbl_name GLOB 'mtb_replacement_*'
  OR name GLOB 'mtb_replacement_*'
  OR (type = 'table' AND name = 'case_refresh_items'))
ORDER BY type, name`;

export function assertV1Database(environment, databaseId) {
  if (
    !databaseId ||
    installations[environment]?.database !== sha256(databaseId)
  )
    throw new Error("cutover_database_identity_mismatch");
}

export function pendingMigrations(migrations, environment, databaseId, query) {
  assertV1Database(environment, databaseId);
  const rows = query(
    "SELECT id, name, applied_at FROM d1_migrations ORDER BY id",
  );
  const entry = rows[72];
  const historical = entry?.name === cohortMigration;
  const expected = [...migrations];
  if (historical) expected.splice(72, 0, cohortMigration);
  const applied = rows.length - Number(historical);
  if (
    applied < 101 ||
    rows.some(({ name }, i) => !name || name !== expected[i])
  )
    throw new Error("cutover_history_mismatch");

  const objects = query(footprint);
  if (historical) {
    const installation = installations[environment];
    const digest = sha256(
      JSON.stringify(objects.map(({ type, name, sql }) => [type, name, sql])),
    );
    if (
      entry.id !== 73 ||
      entry.applied_at !== installation.appliedAt ||
      sha256(databaseId) !== installation.database ||
      digest !== (applied === 101 ? through0100 : after0101)
    )
      throw new Error("cutover_history_mismatch");
  } else if (
    objects.length !== 1 ||
    objects[0].name !== "case_refresh_items" ||
    !objects[0].sql ||
    /\brequested_language\b/iu.test(objects[0].sql)
  ) {
    throw new Error("cutover_history_mismatch");
  }
  return migrations.slice(applied);
}
