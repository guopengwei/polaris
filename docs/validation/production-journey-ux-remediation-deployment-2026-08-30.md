# Production journey and UX remediation deployment — 2026-08-30

## Release identity

| Field | Value |
| --- | --- |
| Environment | Production |
| Git commit | `501ba36e5747e57f3acebf68212aaa953facdf92` |
| Commit subject | `feat: complete journey and ux remediation` |
| Worker | `polaris-app` |
| Cloudflare version | `c4638f83-de91-4827-90e8-74ce7ba815c7` (version 536) |
| Cloudflare deployment | `ba55f913-6d8d-48b1-ba77-41d3c3669f00` |
| Traffic | 100% to the new version |
| Canonical domain | `https://polaris.dpath.ai` |

## Scope decision

This was an intentional app-only release using `pnpm run deploy`. The change
set modifies React Router routes/components, server-side application read
models, localization, tests, documentation, and the route-budget script. It
does not modify:

- D1 schema or migrations;
- Wrangler configuration or bindings;
- queue message contracts;
- Worker entrypoints under `workers/`;
- secret mappings or secret values; or
- release flags.

Existing service-bound and queue/scheduled Workers therefore remained
compatible and were not redeployed. The complete 18-target production order
was still checked with `pnpm deploy:all:dry-run`; all targets were discovered
in the documented order.

## Preflight evidence

| Gate | Result |
| --- | --- |
| `pnpm install --frozen-lockfile` | Passed; lockfile already current |
| `pnpm env:check` | Not applicable on this release host because `.dev.vars` is intentionally absent |
| Remote main-Worker secret inventory | Passed; all nine names required by `WORKER_SECRETS["wrangler.jsonc"]` were present |
| `pnpm lint` | Passed |
| `pnpm test` | 408 files passed; 2 skipped; 2,556 tests passed; 3 skipped |
| `pnpm build` | Passed |
| `pnpm perf:route-budgets` | Passed all absolute and regression budgets |
| `pnpm deploy:all:dry-run` | Passed; 18 targets discovered |
| `git diff --check` | Passed before commit |
| Pre-commit repository hygiene, Biome, and TypeScript | Passed |
| Commit message validation | Passed |

The missing-local-env exception follows the deployment runbook. This release
adds or rotates no secret. Wrangler authenticated to the intended account and
the read-only production inventory contained every main-app secret name from
`scripts/env/push-secrets.mjs`; no secret value was printed or changed.

No migration command or secret-push command was run.

## Release flags preserved

The deployment output confirmed these relevant production values:

- `CAREGIVER_MANAGE_CAPABILITIES_V1 = "false"`;
- `PROFESSIONAL_GRANTED_PATIENT_WORKFLOWS = "false"`;
- `RUN_ALL_ORCHESTRATION_V2 = "true"`; and
- `RUN_ALL_ORCHESTRATION_V2_PERCENT = "5"`.

The deployment did not broaden authorization or activate a capability rollout.

## Deployment result

Wrangler 4.125.0 built the app, uploaded 311 changed static assets, uploaded
the `polaris-app` Worker, and updated its triggers successfully on the first
attempt. Reported Worker startup time was 35 ms. Version and deployment
inventory then confirmed version
`c4638f83-de91-4827-90e8-74ce7ba815c7` serving 100% of traffic.

The immediately preceding production version is
`9d9ac1ce-ff93-46e2-b7a6-50fda452ad58` (version 535). Preserve durable rows and
use the normal Worker version rollback procedure if a compatible forward fix
is not possible.

## Production smoke checks

Checks used the canonical production domain and a release-verification user
agent.

| Path | Expected | Observed |
| --- | --- | --- |
| `/` | HTTP 200, one `#app-main-content`, one `h1`, clinician entry present | Passed |
| `/auth/sign-in` | HTTP 200, one `#app-main-content`, one `h1` | Passed |
| `/auth/check-email` without state | Redirect to signup | HTTP 302 to `/auth/sign-up` |
| `/dashboard/reports` without session | Unauthorized | HTTP 401 |
| `/dashboard/support/queue` without session | Unauthorized | HTTP 401 |
| `/admin/operations` without session | Unauthorized | HTTP 401 |
| Hashed client asset from the landing document | HTTP 200 | Passed |

The optional `workers.dev` hostname timed out from the release host, but the
canonical custom domain and deployed-version inventory both passed. No live
authenticated persona or Playwright/axe staging run was performed as part of
this production command. Those human/staging checks remain separate from this
deployment record.
