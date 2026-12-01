# Dependency advisory triage

The November 30 candidate upgrades Better Auth to 1.7.7 and gaxios to 7.3.1. The latter removes the production rimraf/glob/minimatch dependency chain. A fresh registry audit reported zero findings. The [account migration](auth-account-identity-migration.md) retains both identity keys through rollback.

The November 29, 2026 production dependency audit at commit `7e092c51` reported 29 package/version matches across 20 advisories. The compatible patch set leaves six matches across five advisories, including one critical and one high in Better Auth. The unchanged high-severity audit gate still fails.

## Dependency paths and runtime evidence

- **Better Auth** handles HTTP authentication through `app/lib/auth/auth.server.ts`. Its Drizzle adapter uses SQLite. The server enables email/password and optionally Google OAuth and supplies an empty plugin list. A scan of the built server JavaScript found neither optional plugin endpoint. The regression test exercises this configuration and confirms that a signed-out cookie cannot retrieve the session.
- **Vite and Vitest** appear in the production audit through Better Auth's resolved Vitest peer. The affected handlers serve development and test traffic. The release command builds static client assets and a Worker. The built server JavaScript contained neither the open-in-editor endpoint marker nor the Vitest mocker marker. The Vite 7 range now starts at 7.3.7 and resolves to 7.3.8. Vitest and its mocker resolve to 4.1.12.
- **Undici 7** reaches the dependency graph through `@ai-sdk/provider-utils` and OpenAI's optional peer. **Undici 8** reaches it through Vitest's jsdom peer. The provider utility's installed `getDefaultDownloadFetch` selects native fetch in workerd. Its Node branch creates an Agent with a DNS lookup callback. The app and Worker sources do not import Undici directly. A Node consumer can still reach that library. Both lines are patched. The existing workspace overrides also affect local Miniflare's exact 7.29.0 pin. The other parent ranges permit the replacements (provider-utils ^7.29.0, OpenAI >=5 <9, jsdom ^8.9.0). Remove the matching override when all resolved parents, including Miniflare, support and resolve to patched versions on a clean install.
- **Glob and minimatch** arrive through `@google/genai → google-auth-library → gaxios → rimraf → glob → minimatch`. gaxios 7.1.3's published runtime JS under `build/{esm,cjs}/src` does not import rimraf. Polaris has no direct app/Worker imports of glob or minimatch. The fixes cross rimraf's glob ^10.3.7 and glob's minimatch ^9.0.4 ranges. Recheck these two moderate matches on a compatible parent upgrade.

## Advisory register

The table records maintainer publication dates and patched floors for the versions installed at the baseline. “Updated” means the lockfile no longer matches that advisory.

| Maintainer advisory | Published | Baseline match | Patched floor | Runtime prerequisite and disposition |
| --- | --- | --- | --- | --- |
| [GHSA-698v-4r3x-3vcv](https://github.com/vitejs/launch-editor/security/advisories/GHSA-698v-4r3x-3vcv) | 2026-10-06 | vite 7.3.6 | 7.3.7 | Windows editor command escaping; local Vite editor handler. Updated. |
| [GHSA-r825-w8mm-5pxw](https://github.com/vitejs/launch-editor/security/advisories/GHSA-r825-w8mm-5pxw) | 2026-10-06 | vite 7.3.6 | 7.3.7 | Editor option handling; local Vite editor handler. Updated. |
| [GHSA-587h-7wmj-h5pm](https://github.com/vitejs/launch-editor/security/advisories/GHSA-587h-7wmj-h5pm) | 2026-10-06 | vite 7.3.6 | 7.3.7 | Windows file checks; local Vite editor handler. Updated. |
| [GHSA-9jrq-w75r-8gcw](https://github.com/vitejs/vite/security/advisories/GHSA-9jrq-w75r-8gcw) | 2026-10-06 | vite 7.3.6 | 7.3.7 | Custom middleware serving scripts across origins; development server. Updated. |
| [GHSA-rq7h-c2jc-7f22](https://github.com/vitejs/vite/security/advisories/GHSA-rq7h-c2jc-7f22) | 2026-10-06 | vite 7.3.6 | 7.3.7 | Files served by the development server under certain directory layouts. Updated. |
| [GHSA-qxg6-89mg-rqv8](https://github.com/vitest-dev/vitest/security/advisories/GHSA-qxg6-89mg-rqv8) | 2026-10-16 | @vitest/mocker 4.1.11 | 4.1.12 | Manual mock registration in a listening Vitest browser server. Updated. |
| [GHSA-xp26-3454-mjgp](https://github.com/vitest-dev/vitest/security/advisories/GHSA-xp26-3454-mjgp) | 2026-10-16 | @vitest/mocker 4.1.11 | 4.1.12 | Mock redirect path matching on a Windows Vitest browser server. Updated. |
| [GHSA-4qv8-2p9j-2685](https://github.com/nodejs/undici/security/advisories/GHSA-4qv8-2p9j-2685) | 2026-10-15 | undici 8.10.2, 7.29.1 | 8.12.2, 7.30.1 | EventSource parser buffering in Undici. Updated. |
| [GHSA-f72v-6w45-q472](https://github.com/nodejs/undici/security/advisories/GHSA-f72v-6w45-q472) | 2026-10-15 | undici 8.10.2, 7.29.1 | 8.12.2, 7.30.1 | Integrity metadata handling in Undici fetch. Updated. |
| [GHSA-xjj6-f33q-929c](https://github.com/nodejs/undici/security/advisories/GHSA-xjj6-f33q-929c) | 2026-10-15 | undici 8.10.2, 7.29.1 | 8.12.2, 7.30.1 | Excessive response encodings in Undici fetch. Updated. |
| [GHSA-44jh-23m7-hpcf](https://github.com/better-auth/better-auth/security/advisories/GHSA-44jh-23m7-hpcf) | 2026-09-30 | better-auth and @better-auth/drizzle-adapter 1.7.1 | 1.7.7 | Concurrent rate limiting with the PostgreSQL adapter. Polaris uses SQLite/D1. Retained. |
| [GHSA-r4xp-prcw-77qf](https://github.com/better-auth/better-auth/security/advisories/GHSA-r4xp-prcw-77qf) | 2026-09-30 | better-auth 1.7.1 | 1.7.7 | OAuth Proxy plugin. Absent from the production server plugin list. Retained. |
| [GHSA-965c-763c-88jm](https://github.com/better-auth/better-auth/security/advisories/GHSA-965c-763c-88jm) | 2026-09-30 | better-auth 1.7.1 | 1.7.7 | Magic Link plus OAuth state. Google social login is optional, Magic Link is absent. Retained. |
| [GHSA-4w7w-5xrc-9h26](https://github.com/nodejs/undici/security/advisories/GHSA-4w7w-5xrc-9h26) | 2026-10-15 | undici 8.10.2, 7.29.1 | 8.12.2, 7.30.1 | Shared Undici cache combined with redirect handling. No such composition in app or Worker sources. Updated. |
| [GHSA-2m5v-pch6-74hx](https://github.com/nodejs/undici/security/advisories/GHSA-2m5v-pch6-74hx) | 2026-10-15 | undici 8.10.2, 7.29.1 | 8.12.2, 7.30.1 | TLS options on an Undici Agent. Provider download code selects native fetch on workerd. Updated. |
| [GHSA-qrxm-fqhp-jwvm](https://github.com/nodejs/undici/security/advisories/GHSA-qrxm-fqhp-jwvm) | 2026-10-15 | undici 8.10.2, 7.29.1 | 8.12.2, 7.30.1 | TLS 1.2 certificate renegotiation on Node connections. Updated. |
| [GHSA-9fm3-97px-rjf6](https://github.com/nodejs/undici/security/advisories/GHSA-9fm3-97px-rjf6) | 2026-10-15 | undici 8.10.2, 7.29.1 | 8.12.2, 7.30.1 | Automatic PONG buffering on an Undici WebSocket client. Updated. |
| [GHSA-55wc-3pg8-jfw6](https://github.com/nodejs/undici/security/advisories/GHSA-55wc-3pg8-jfw6) | 2026-10-15 | undici 8.10.2, 7.29.1 | 8.12.2, 7.30.1 | Decompression interceptor in Undici. No application interceptor composition. Updated. |
| [GHSA-3g3m-2fjr-6pw4](https://github.com/isaacs/node-glob/security/advisories/GHSA-3g3m-2fjr-6pw4) | 2026-10-27 | glob 10.5.0 | 14.0.2 | Filesystem glob traversal with cancellation. No application glob invocation on this dependency path. Retained. |
| [GHSA-g3hv-75wg-m249](https://github.com/isaacs/minimatch/security/advisories/GHSA-g3hv-75wg-m249) | 2026-10-27 | minimatch 9.0.7 | 11.0.1 | Large user-supplied glob patterns. No application pattern input on this dependency path. Retained. |

## Original auth migration decision

Better Auth 1.7.7 and its matching adapter clear the high-severity audit gate in a candidate install, but fail authentication against the current schema. Existing sign-in, sign-up and rate-limit tests report a required column that the new adapter never writes, `account.issuer`. Migration `0053_better_auth_account_issuers.sql` made that column mandatory and created a unique index on (issuer, accountId). Starting in 1.7.3 the library identifies accounts by (providerId, accountId).

A separate account migration needs a read-only inventory of duplicate provider/account pairs and issuer mappings, a collision-handling decision preserving distinct users, and a cutover that pauses account writes. Keep historical issuer values until their retention and compatibility are decided. Validate existing credential and Google accounts, new accounts, linked identities, pending OAuth transitions and rollback against the revised schema before releasing the combined migration. The candidate upgrade was removed from this patch. [Better Auth migration guide](https://better-auth.com/docs/guides/1-7-upgrade-guide)
