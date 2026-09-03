# Production analysis source-label removal — 2026-09-04

Environment: Cloudflare production (top-level Wrangler configuration)

Source commit: `29ba8b70` (`fix: remove redundant analysis source labels`)

## Scope

The release removes the generic `Governed patient snapshot` and
`Authorized guideline package` labels from analysis-report presentation and
Markdown/plain-text distribution. Evidence source IDs remain in the manifest
for validation, and concrete presented source titles remain visible.

The shared distribution module is used by both the main app and PDF Worker,
so the complete 18-Worker graph was deployed to keep interactive and generated
report output aligned. No secret, binding, queue, release-flag, or provider
configuration changed.

## Prerequisites and migrations

- `pnpm install --frozen-lockfile`: passed.
- `pnpm env:check`: exited 1 because this release host intentionally has no
  `.dev.vars`.
- Read-only production secret inventory confirmed every secret name required
  by the affected main app; the PDF Worker has no mapped secret requirement.
  No secret value was printed, added, rotated, or pushed.
- `pnpm lint`: passed, including Biome, i18n, D1 write-model, module-size, and
  TypeScript checks. Existing warning-level diagnostics remained non-blocking.
- Full Vitest run: 411 files and 2,573 tests passed; 2 files and 3 tests were
  skipped by their existing conditions.
- `pnpm build`: passed for client and SSR output.
- `pnpm deploy:all:dry-run`: discovered all 18 targets in the documented
  dependency order.

Production migration inventory found additive migrations
`0061_analysis_request_identity.sql` and
`0062_report_index_query_indexes.sql` pending. `pnpm db:apply-prod` applied
both before Worker deployment. A post-deploy inventory reported no pending
migrations.

## Deployment result

`pnpm deploy:all:production` built once and deployed all 18 targets in order.
All 18 succeeded without exhausting retry policy. The directly affected
versions serve 100% of traffic:

| Worker | Version |
| --- | --- |
| `polaris-app` | `463649e4-36eb-411c-a184-318af127146a` |
| `polaris-pdf` | `99f2d4ef-8975-45d6-83a5-dbc0f9e8f0f7` |

## Verification

| Check | Result |
| --- | --- |
| `/` | HTTP 200 |
| `/auth/sign-in` | HTTP 200 |
| `/dashboard/reports` without a session | HTTP 401 |
| `/admin/operations` without a session | HTTP 401 |
| Main-app deployment status | New version at 100% |
| PDF deployment status | New version at 100% |
| LLM jobs queued without dispatch for more than 90 seconds | None |
| Campaign exports queued without dispatch for more than 90 seconds | 0 |
| Terminal-state reconciliation dry run | No candidates or findings |

No production patient credential was used. The label-removal behavior is
covered by the analysis workspace and distribution tests; authenticated report
inspection remains a separate human verification step.

## Rollback

If a compatible forward fix is not possible, restore the preceding immutable
versions for the affected targets:

- `polaris-app`: `6cee65ee-ea5a-49e0-a90a-324d03a87e61`
- `polaris-pdf`: `309c3895-3442-49d4-87fb-e677b67afcc1`

Migrations `0061` and `0062` are additive and should remain applied during a
code rollback.
