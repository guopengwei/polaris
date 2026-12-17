# Better Auth account identity migration

Better Auth 1.7.1 reads OAuth accounts by issuer and subject. Better Auth 1.7.7 uses the configured provider ID and subject. Polaris migration 0053 also made the issuer column mandatory. Upgrading the library alone previously caused the adapter to reject normal sign-in. This rehearsal evaluates 1.7.7 with synthetic SQLite records, the Polaris auth server and its actual Drizzle adapter. The initial rehearsal used a nullable issuer. The release uses the additive design below. [Maintainer upgrade guide](https://better-auth.com/docs/guides/1-7-upgrade-guide)

## Approved rolling cutover

Migration 0095 adds the unique provider/subject index in one D1 migration. A transaction guard checks issuer mappings, credential ownership, blank subjects and orphaned users. Duplicate provider/subject keys fail index creation. D1 serializes writes for the migration; the table, mandatory issuer, existing unique index, user IDs and active sessions survive. A Better Auth server hook supplies the canonical issuer on every new credential or Google account. This keeps the previous Worker able to read accounts created after the upgrade.

Before applying to either environment, capture a D1 Time Travel bookmark. Apply migrations to staging, then deploy the patched Workers, verify sign-in and sign-out with the dedicated personas and pass the revision-pinned browser suite. Production preparation depends on that suite. For an application rollback, restore the previous Worker version and keep both compatible indexes. Removing only the new index is an option after rolling every reader back. A database restore overwrites later writes and needs separate incident reconciliation.

On November 30, the additive migration and index removal ran against disposable synthetic tables in the remote staging D1 database. Both an original credential row and a Google row created after upgrade survived rollback. All three configured synthetic staging personas authenticated and signed out on the previous deployment.

## Candidate schema and invariants

The candidate retains every account column and preserves each existing issuer. It makes issuer nullable and replaces the unique index on `(issuer, accountId)` with a unique index on `(providerId, accountId)`. Both columns of the new key remain mandatory. The local account row ID, owning user ID, password hash, grant scope, tokens, expiry times and timestamps survive the copy. The user foreign key still cascades on deletion. Session and user tables stay in place.

The fixture accepts the two provider configurations implemented by Polaris. A credential account must use its own user ID as its account ID and have the legacy issuer `local:credential`. A legacy Google account must use `https://accounts.google.com`. The new library may leave issuer empty (SQL NULL) on new rows. A subject shared by distinct providers can continue to belong to distinct users. A repeated provider/subject pair blocks upgrade, including when both records have the same owner. An unexpected issuer, disabled historical provider or mismatched credential requires an ownership decision before cutover. The fixture never resolves these by choosing a row or matching email.

## Local reproduction

Run from a clean checkout with frozen dependencies.

```sh
corepack pnpm exec vitest run tests/auth-account-identity-migration.test.ts
```

The test creates an in-memory database from the repository migrations and seed. Each SQL fixture executes inside one local SQLite transaction. The seeded credentials, Google rows and verification-email delivery double are synthetic. The harness checks both auth lookup dimensions, sign-up, sign-in, session ownership and rollback of accounts created after cutover. [Test](../../tests/auth-account-identity-migration.test.ts) · [Upgrade fixture](../../tests/fixtures/auth-account-identity/upgrade.sql) · [Rollback fixture](../../tests/fixtures/auth-account-identity/rollback.sql)

For the candidate run, use a separate disposable checkout. Install `better-auth@1.7.7` exactly and verify the lock resolves its Drizzle adapter at 1.7.7. In that checkout's `app/lib/database/identity-schema.ts`, declare `issuer: text("issuer")` and use `uniqueIndex("account_providerId_accountId_uidx").on(table.providerId, table.accountId)`. Leave historical migrations intact so the test starts on the real 0053 account shape. Run the same command. For the existing auth/provider regression suite, apply the upgrade fixture to the disposable test database after migrations and before auth initialization. Keep the migration test on its original context since it exercises both directions itself.

| Local run | Outcome |
| --- | --- |
| Current Better Auth 1.7.1, migration contracts | 5 passed |
| Better Auth and Drizzle adapter 1.7.7, candidate mapping, migration contracts | 5 passed |
| Candidate on upgraded synthetic database, SEC-01 auth/provider suites | 24 passed, 2 previously skipped |
| Duplicate keys, same owner and different owners | Both upgrades rejected. Original schema and complete rows retained. |
| Legacy sign-in and new registration | Authenticated session and registered credential point to the expected user. Two provider lookups sharing one subject return their original owners. |
| Rollback after new credential and Google writes | Complete historical rows preserved. Mapped new accounts retain owners. Original and newly registered credentials authenticate. Foreign-key check clean. |
| Unrecognized provider after cutover | Rollback rejected atomically. The upgraded data remains available. |

The Google check uses synthetic account records and the real local Better Auth adapter. A Google authorization redirect, token exchange, pending OAuth flow and external email delivery require separate staging verification.

## Local D1 migration rehearsal

On November 30 a disposable Wrangler D1 database used the deployed production account table and index declarations with a synthetic user. The upgrade and rollback fixtures ran as numbered migrations via `wrangler d1 migrations apply DB --local`. Each fixture used a regular guard table dropped in the same migration in place of the SQLite TEMP table. After upgrading, the rehearsal inserted a Google account with a NULL issuer. Rolling back preserved the credential account, assigned the expected issuer to the new Google record, and returned an empty foreign-key check. A second database contained a duplicate provider/subject pair with distinct historical issuers. The upgrade failed, both original rows and the issuer index survived, and the migration ledger contained only the baseline migration.

## Historical table-rebuild procedure

1. In a separately authorized inventory, compare actual account columns, indexes, foreign keys and triggers with migration 0053. Check inbound references before any table rebuild. Count duplicate provider keys and cross-owner groups per provider, unexpected providers or issuers, empty subjects, credential owner mismatches and orphaned owners. Return aggregate counts to the ticket. Route individual anomalies through restricted identity review. Confirm the configured Google connection and any historical aliases identify the same verified provider subjects.
2. Prepare a reviewed D1 migration and matching Drizzle declaration from the verified environment schema. Confirm D1 migration atomicity, foreign-key behavior, space, execution limits and tested recovery on a staging copy. The fixtures rely on local SQLite transactions and temporary tables. A production procedure must use the environment's supported migration tooling. Preserve any additional indexes, triggers or columns identified by the inventory.
3. Coordinate a write pause across auth handlers and background writers. Allow in-flight sign-in/linking flows to finish or restart them. Record a tested recovery point and recheck the aggregate guards inside the cutover window. Apply the migration and patched application as one coordinated release. Check existing credential sign-in, a verified Google redirect to its original owner, new enrollment, account linking, session revocation and privilege boundaries before reopening writes.
4. To roll back, pause writers again and inspect records created since cutover. Keep stored legacy issuer values. Fill only approved missing issuers from the validated provider mapping, retain the account row and user IDs, verify that restoring the issuer/subject unique index succeeds, and restore the mandatory issuer declaration and 1.7.1 package together. An unknown mapping or duplicate old key blocks rollback for identity review. Restoring an old database snapshot after new writes needs separate reconciliation to preserve those users and sessions.

The local rehearsal preceded the read-only staging and production inventory on November 30. Aggregate checks and live verification are recorded in the [release receipt](../validation/architecture-governance-release-2026-11-30.md). The approved additive migration ultimately shipped to both environments. The receipt records the live account and index counts, session checks, browser results and limits of Google provider testing.
