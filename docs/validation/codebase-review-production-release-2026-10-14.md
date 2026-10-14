# October 14 codebase-review deployment

Source commit: `bf63bdfa4ae307c12acb9adea0fde7b8036120ad` (`fix: resolve October 14 codebase review findings`).

The release resolves the 29 findings mapped in
[the remediation ledger](../../.scratch/codebase-review-2026-10-14/REMEDIATION.md).
It includes upload authorization and patient isolation, report freshness and
pagination, fenced canonical execution and recovery, durable notification/payment
attempt budgets, account artifact erasure, template safety, and analytics ingress
hardening. No new secret or binding was required.

## Preparation

- Source snapshot committed with Biome, TypeScript, repository hygiene and
  Conventional Commit hooks passing.
- Frozen-lockfile install passed with the pinned pnpm 10.17.1. The initial global
  pnpm 11 invocation refused to replace the installed modules; no replacement or
  dependency upgrade was performed.
- Full Vitest suite: 471 files and 3,099 tests passed; 2 files / 3 live tests
  skipped. The passing run used 30-second test/hook timeouts; assertions and
  repository defaults were unchanged.
- Lint, route asset budgets, repository hygiene, environment-specific builds and
  Wrangler packaging dry runs for all 19 targets in each environment passed.
- `.dev.vars` is absent on this release host. The documented deployment exception
  was used: remote secret names were inventoried against `WORKER_SECRETS`, and all
  production requirements were present. No secret values were copied or logged.
- Before/after version inventories verify secrets, non-secret binding identities,
  and configured variables. Existing provider, email, payment and clinical gates
  were preserved.

## Migrations and recovery

Staging applied pending migrations `0078`–`0089`; production applied `0086`–`0089`.
All migrations were applied before dependent code, and both environments report
no pending migrations. Existing staging fixtures were not reseeded.

Pre-migration D1 Time Travel bookmarks:

- Staging: `00001e43-00000012-00005104-87f072193e078138cb78a753dbb5431d`.
- Production (2026-10-14 14:42:39 UTC):
  `0000ea66-00004c58-00005104-1e5c30e70383e3865db03140c902d8d7`.

Keep migrations `0086`–`0089` on application rollback. The pre-release inventory
records the previous immutable Worker versions; database Time Travel is a
separate recovery operation, not part of an automatic application rollback.

The production Case Refresh pointer remains
`release-0fa53ff61ae035c9c3e9df533664cdf3`, previous
`release-ef4915fb1acffe0fc117d23627ddee1a`, revision **6**. Staging has no active
release activation row. No clinical release set was activated.

## Validation scope

HTTP checks cover home/sign-in for browser and bot user agents, protected HTML
redirects, unauthenticated messaging API rejection, and six Worker health
endpoints. Initial smoke-script mistakes used `/sign-in` instead of
`/auth/sign-in` and omitted Wrangler's default staging name suffix; those were
corrected in the validation script, without application changes.

Authenticated staging journeys were not exercised: the host has no
`.wrangler/staging-bootstrap.json` credentials. The attempt stopped before any
sign-in request. Credentials and fixtures were not reset. Live provider calls,
email delivery, payment submission, uploads and distributed failure injection
were not initiated by verification; local regression tests cover those changes.
Read-only recovery inventories do not repair historical patient documents or
ambiguous orphan artifacts. See [recovery procedures](../operations/codebase-review-recovery.md).

## Completed deployment and live results

Completed 2026-10-14T14:49:14.977Z. Staging and production each deployed all
19 Workers, with zero failed targets and no deployment retries. The repository
deploy script used the environment-specific verified build with `--skip-build`.

- All 38 active versions match the deployment logs at 100% traffic.
- All 15 HTTP checks passed in each environment (30 total).
- Both environments: zero foreign-key violations, stale LLM dispatches, stale
  export dispatches, exhausted due emails, or missing snapshot heads.
- Both terminal reconciliation dry runs: zero candidates/findings and no writes.
  Deep Search repair inventory/count also found zero candidates.
- New principal/lease columns, artifact-erasure and summary-outbox triggers,
  and guarded terminal-repair schema are present in both databases.
- Remote queue settings confirm `max_retries: 4` for notifications and payments
  in both environments. Analytics public and preview URLs are disabled;
  production cron schedules remain active and staging has none.
- The new staging Case Refresh and production document versions each completed
  a scheduled invocation without exceptions. Production Case Refresh health
  passed, but no scheduled event appeared in its bounded 45-second tail window.

## Immutable Worker versions

| Configuration | Staging version | Production version |
| --- | --- | --- |
| `wrangler.guideline.jsonc` | `2b472cb6-8746-4c21-b1b8-9f7d2b605404` | `33b2cebc-98bc-4b62-8138-05f88b4860db` |
| `wrangler.deep-search.jsonc` | `8024753f-a6f8-4fa4-a304-3c8b89b6b5c9` | `14db524e-9cdd-4430-97da-f47497030433` |
| `wrangler.ai.jsonc` | `6f3bde0b-6590-41f6-ab91-60b108cde4a4` | `81afbf6a-9a09-4e89-88a5-95e06f646778` |
| `wrangler.doc.jsonc` | `c9eba400-ee62-4276-afae-5a8108e324cb` | `d0d1caf8-b9f3-40ea-82a2-34469a5cc4a6` |
| `wrangler.second-opinion.jsonc` | `70f681c8-8078-4b6c-addf-bd507592a0d1` | `2c03b4c8-2190-4df3-b288-814a2513aaf6` |
| `wrangler.trials.jsonc` | `b3423053-5cbd-4015-8a04-5c6db9860b9b` | `9ef11b79-4962-4837-b1bc-53411cf22dad` |
| `wrangler.molecular-tumor-board.jsonc` | `334b336d-5af2-4c60-a2a6-7757e883333d` | `db947bc3-469d-4561-b984-7d79752cf350` |
| `wrangler.pro-reports.jsonc` | `699b2cda-88da-4eb1-b0c1-e2357a65c55e` | `a1ba4037-5b59-434a-a44f-f59736ee22c0` |
| `wrangler.pdf.jsonc` | `336c1bb5-4240-4962-9fa2-bf0fb7a831e6` | `84fd668c-add8-49da-9e9f-b5aee1b68fe5` |
| `wrangler.case-refresh.jsonc` | `e28f0078-2c45-454f-806e-25f46565cf4e` | `da49331a-1d64-4740-ac35-e3f6fecb6bcd` |
| `wrangler.jsonc` | `1b8b4a44-7a20-424f-9222-838035c45507` | `d903b1e3-b377-45d7-8391-aeb140c62e73` |
| `wrangler.payments.jsonc` | `2e13e0ab-d670-43a0-8bc0-28c5f554b9a1` | `6b802be8-0300-419e-9122-4e7c856531e7` |
| `wrangler.notifications.jsonc` | `11d588a2-0fc0-4c60-8f7e-44077a53c110` | `2d0c4185-0b6a-400e-b967-31bd0a968253` |
| `wrangler.gemini-proxy.jsonc` | `6502d172-e6b0-4872-9ec4-9efcc264b115` | `6fbd6310-e3a6-4fad-a92d-779162a6a4c9` |
| `wrangler.payouts.jsonc` | `ae60ce08-6992-4ea0-867b-55765a8d68bc` | `5dfa1c0b-3b49-4fc6-ab07-f5467ee0d3f7` |
| `wrangler.cohorts.jsonc` | `1ed1b0c2-fb1a-418d-a735-775ef5826a48` | `236d4a59-413f-4536-a5e6-46dd91c56991` |
| `wrangler.exports.jsonc` | `bd7d555d-972e-46c9-aed4-9244e2a5ae75` | `b8c29898-21d8-4cbe-8529-fb901d7b92c7` |
| `wrangler.cleanup.jsonc` | `545eec37-31ac-43e1-9297-509dab658a80` | `de7ec1e4-e1cb-45c2-a8b4-bf59c9c4b024` |
| `wrangler.analytics.jsonc` | `15d3cf47-ef63-4e7e-9f87-3ee4e8ab0ace` | `d4dee17e-611b-4c56-a8bb-90b52ab288ef` |

## Evidence

The [deployment evidence directory](../../.scratch/codebase-review-2026-10-14/deployment/)
contains build/package logs, migration results, deployment output, HTTP results,
content-free database checks, remote queue/ingress settings and bounded tail
summaries. The [review directory](../../.scratch/codebase-review-2026-10-14/)
contains the before/after version inventories and full local verification logs.

Production: [polaris.dpath.ai](https://polaris.dpath.ai).
