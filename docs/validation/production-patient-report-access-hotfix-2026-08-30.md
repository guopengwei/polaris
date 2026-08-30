# Production patient report access hotfix — 2026-08-30

## Release identity

| Field | Value |
| --- | --- |
| Environment | Production |
| Feature commit | `604230c4` (`fix: restore patient advanced report access`) |
| Release head | `80eb41ba` (`fix: preserve tumor board layout contract`) |
| Worker | `polaris-app` |
| Cloudflare version | `2117e16b-70ff-4f22-a4b9-51122fbeaeaf` |
| Deployment time | `2026-08-30T08:52:44.347Z` |
| Traffic | 100% |
| Canonical domain | `https://polaris.dpath.ai` |

## Scope

This was an intentional app-only deployment with `pnpm run deploy`. It restores
patient read access to existing Second Opinion, Deep Search, and Molecular
Tumor Board reports while preserving server-side denial of patient generation
actions. It also normalizes legacy microsecond report timestamps in the report
index.

The release changes no D1 schema, migrations, Worker entrypoints, bindings,
queue contracts, secrets, or release flags. No migration or secret-push command
was run.

## Preflight

- `pnpm install --frozen-lockfile`: passed; lockfile unchanged.
- `.dev.vars`: intentionally absent on the release host.
- Main-app remote secret-name inventory: all nine names required by
  `WORKER_SECRETS["wrangler.jsonc"]` were present; no values were printed or
  changed.
- `pnpm lint`: passed, including Biome, i18n, D1 write-model, module-size, and
  TypeScript gates.
- Full Vitest run: 406 files and 2,556 tests passed before two layout-contract
  failures were corrected; the affected 25-test suite then passed.
- `pnpm build`: passed for client and SSR output.
- `pnpm deploy:all:dry-run`: passed all 18 target discoveries in order.
- Repository hygiene, commit hooks, and `git diff --check`: passed.

## Deployment result

Wrangler 4.125.0 uploaded seven changed assets and deployed `polaris-app` on
the first attempt. Reported startup time was 32 ms. Deployment inventory
confirmed version `2117e16b-70ff-4f22-a4b9-51122fbeaeaf` serving 100% of
traffic. The immediately preceding version is
`c4638f83-de91-4827-90e8-74ce7ba815c7`.

## Smoke verification

| Path | Observed |
| --- | --- |
| `/` | HTTP 200 |
| `/auth/sign-in` | HTTP 200 |
| `/dashboard/reports` without session | HTTP 401 |
| `/dashboard/second-opinion` without session | HTTP 401 |
| `/dashboard/deep-search` without session | HTTP 401 |
| `/dashboard/molecular-tumor-board` without session | HTTP 401 |

No production patient credential was used during deployment verification.
Patient read access and patient mutation denial are covered by the focused
route regression tests.
