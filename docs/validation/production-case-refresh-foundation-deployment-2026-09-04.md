# Production Case Refresh foundation deployment — 2026-09-04

> Historical foundation receipt. Production was subsequently activated at
> revision 4; see [Production Case Refresh cutover — 2026-09-05](production-case-refresh-cutover-2026-09-05.md).

## Release identity

| Field | Value |
| --- | --- |
| Environment | Production |
| Git commit | `7fbb2dfcd1600faa7d2a6b8be16f800849a41496` (`feat: add release-aware case refresh`) |
| Canonical domain | `https://polaris.dpath.ai` |
| Deployment mode | Additive schema and dormant v3-capable Worker graph |
| Case Refresh activation | Not activated |

The tested release commit was pushed to `origin/main` before any production
schema or Worker mutation.

## Scope

This release deployed the additive Case Refresh schema, the dedicated
`polaris-case-refresh` queue consumer and one-minute reconciler, release-aware
producers and workload adapters, immutable trial assessment batch storage, and
the Admin Operations/read-path support needed for a later controlled cutover.

It did not create or activate a release set, start the historical backfill, or
switch production orchestration. The `release_activations` pointer remains
empty, so existing requests continue to use the legacy-compatible runtime.

## Preflight evidence

| Gate | Result |
| --- | --- |
| Cloudflare identity | Authenticated to account `e088ff4cfbabbcf4f331f420b459d417` with Worker, D1, Queue, and storage permissions |
| `.dev.vars` | Intentionally absent; the documented deployment-host exception applies because no secret was added or rotated |
| Production secret-name inventory | Existing main-app secrets present; the new Worker requires no secret |
| `pnpm install --frozen-lockfile` | Passed |
| `pnpm lint` | Passed, including Biome, i18n, D1 write-model, module-size, and TypeScript gates |
| `pnpm test` | Passed; all 419 discovered test files completed with exit code 0 |
| `pnpm build` | Client and SSR builds passed twice, including the deployment build |
| Wrangler production dry runs | Passed for all 19 Worker configurations |
| Repository hygiene and `git diff --check` | Passed |
| Commit and push | Hooks passed; commit reached `origin/main` without force |

## Infrastructure and migrations

The release created only these missing production queues:

- `polaris-case-refresh`
- `polaris-case-refresh-dead-letter`

Queue inventory after deployment showed seven producers and one consumer on
`polaris-case-refresh`, with the dead-letter queue provisioned separately.
Staging resources were not changed.

`pnpm db:apply-prod` applied migrations `0063` through `0069`. Wrangler
executed the migration statements successfully, and the repeated remote
migration listing reported no migrations to apply. The migrations are
additive; no historical report body or legacy column was deleted or rewritten.

## Deployment result

`pnpm deploy:all:production` built the application and deployed all 19 targets
in dependency order. All 19 succeeded and none exhausted the retry policy.

| Worker | Cloudflare version |
| --- | --- |
| `polaris-guideline` | `4565e88c-5beb-4e5a-b1a2-98dad021ed1d` |
| `polaris-deep-search` | `51b27db4-17e8-4ece-a2bb-c124af3eb802` |
| `polaris-ai` | `35a86f99-e35f-4304-b5cb-83e2b3936338` |
| `polaris-doc` | `75624485-3844-48fe-87e9-5080626cd2ee` |
| `polaris-second-opinion` | `da6ed4e0-4f3d-4f01-bb08-58baa03eb92a` |
| `polaris-trial-matcher` | `7fb33727-244b-47c2-8f10-11a3cd1ffa6a` |
| `polaris-molecular-tumor-board` | `75fc3397-1eb5-41bd-85ef-1e992b1d4730` |
| `polaris-pro-reports` | `46ca2977-4f1f-4f83-823e-c8aba580d5ea` |
| `polaris-pdf` | `cdf09200-696a-4ced-a363-314ba85dcf58` |
| `polaris-case-refresh` | `64b9a7e3-1a6e-4aef-8f6a-19651065a45c` |
| `polaris-app` | `670dcdeb-8c02-4aaa-8c87-126050efc68a` |
| `polaris-payments` | `cf43f7d7-fce4-4d69-b21f-52fc89ba746f` |
| `polaris-notifications` | `b8bdc403-ff57-442f-80d4-1290029a4337` |
| `polaris-gemini-proxy` | `6163b07e-864f-469e-9db9-006bcda5a5c2` |
| `polaris-payouts` | `7d17363e-5e73-4783-b69f-1b2a1d2e9498` |
| `polaris-cohort-matcher` | `2ae4782b-24f4-422e-b3cf-0119e352465c` |
| `polaris-campaign-exports` | `f398ffda-c7bf-409a-a853-2f320091fa97` |
| `polaris-cleanup` | `52d1387d-a330-43a2-89b0-897bfc03aa6d` |
| `polaris-analytics` | `55b4e0cb-1dc8-4c7c-b48f-6e870691b35a` |

Deployment output confirmed the Case Refresh one-minute schedule, queue
consumer, self-producer, and the four workload dispatch bindings. It also
confirmed the new Case Refresh producer on the main app, document, guideline,
second-opinion, trial-matcher, and molecular-tumor-board Workers.

## Production verification

| Check | Result |
| --- | --- |
| Public application `/` | HTTP 200 |
| `/admin/operations` without a session | HTTP 401, as expected |
| Dedicated/internal Worker roots | HTTP 404, as expected for identifier-only queue Workers with no public route |
| Pending LLM dispatches older than 90 seconds | 0 |
| Pending campaign dispatches older than 90 seconds | 0 |
| Canonical job/refresh-item terminal divergence | 0 |
| Current projections missing provenance | 0 |
| Active admission reservations | 0 |
| Expired admission reservations | 0 |
| Active Case Refreshes | 0 |
| Active release pointer rows | 0 |
| Prepared release sets | 0 |
| Terminal-state reconciliation dry-run | 0 candidates; 0 findings; 0 writes |
| Run-all active/stuck runs | 0 / 0 |
| Run-all duplicate charges/unsettled payments | 0 / 0 |

No patient credential, clinical payload, prompt, source excerpt, report body,
or raw provider response was selected during verification.

## Cutover disposition

The Case Refresh runtime remains dormant. Activation still requires the
documented signed release preparation, staging qualification, complete
historical backfill with two zero-delta scans, cutover invariant review, and a
fresh-session Admin UI compare-and-swap action.

The read-only legacy run-all audit reported historical unexpected terminal
failure rates of 25% for orchestration v1 and 10.9375% for v2. There are no
active or stuck runs and no billing violations, so this did not block the
additive deployment. It remains an explicit investigation and qualification
gate before Case Refresh activation.

## Rollback

Rollback should promote the immediately preceding compatible Worker versions
while preserving migrations `0063`–`0069`, Case Refresh rows, and the new
queues. Because the activation pointer is empty, no Case Refresh runtime
cutover needs to be reversed for this deployment.
