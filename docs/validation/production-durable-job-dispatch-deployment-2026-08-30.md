# Production durable job dispatch deployment — 2026-08-30

## Release identity

| Field | Value |
| --- | --- |
| Environment | Production |
| Durable-dispatch commit | `8dcaa213a5b89dbb06d6d9091578b77eedcb498f` (`fix: make queue dispatch recoverable`) |
| Email-retry hotfix | `3d4563eb57b50b0f9bc36fbd532aed62f0b78af7` (`fix: terminalize exhausted email retries`) |
| Canonical domain | `https://polaris.dpath.ai` |
| Main-app version | `61c4174a-0ef9-42f7-98a5-a7067bf2032f` (version 538) |
| Notification hotfix version | `a48e4c50-990d-4fe9-85e4-3b522bd6a602` (version 428) |
| Traffic | 100% to each listed production version |

The complete Worker graph was deployed from the durable-dispatch commit. A
production state audit then exposed one additional exhausted-email selector
contradiction. That correction was committed, pushed, and deployed only to the
notification Worker because no other bundle, binding, queue contract, or
schema changed in the hotfix.

## Scope

The release separates durable queue dispatch from execution for canonical LLM
jobs and campaign exports. Each owning Worker can recover a persisted job when
the original queue send was interrupted, while generation-aware consumers and
existing execution leases preserve idempotency. The app also recovers stale
report PDF dispatches across all supported report families. The notification
processor now selects due retries at counts 1 and 2, honors `scheduled_at`,
reclaims expired processing leases, and terminalizes exhausted pending rows
without another provider send.

Migrations were additive:

- `0057_durable_llm_job_dispatch.sql` adds dispatch generation, attempt,
  pending/ack timestamps, and a PHI-safe dispatch error to `llm_jobs`.
- `0058_durable_campaign_export_dispatch.sql` adds recoverable payload,
  dispatch attempt/ack state, a PHI-safe dispatch error, and `updated_at` to
  `campaign_export_jobs`.

No secret was added, rotated, printed, or pushed. Existing release flags and
provider policy were preserved.

## Preflight evidence

| Gate | Result |
| --- | --- |
| `.dev.vars` | Intentionally absent on the release host; the documented exception applies because this release changes no secret |
| Remote secret-name inventory | Passed for the main app, AI, guideline, second-opinion, trial, MTB, professional-report, Deep Search, and campaign-export targets |
| Local migration apply | All 59 migrations applied successfully |
| Production migration inventory before release | Exactly migrations `0057` and `0058` pending |
| Production and staging Worker dry-runs | Passed for every changed target; main-app built config also passed |
| `pnpm lint` | Passed, including Biome, i18n, D1 write-model, module-size, and TypeScript gates |
| `pnpm test` after the production audit hotfix | 411 files passed, 2 skipped; 2,568 tests passed, 3 skipped |
| `pnpm build` | Client and SSR builds passed; the production deployment rebuilt successfully |
| Repository hygiene and `git diff --check` | Passed |
| Commit and push | Both release commits passed hooks and reached `origin/main` without force |

The final test run includes explicit cases for a due retry below the cap, an
exhausted retry becoming failed without calling the sender, and a future retry
remaining pending.

## Migration result

`pnpm db:apply-prod` applied both migrations successfully before Worker code
was deployed. A subsequent remote migration listing reported no migrations to
apply. Remote schema inspection confirmed all five dispatch columns on
`llm_jobs` and the payload, acknowledgement, attempt, safe-error, and update
columns on `campaign_export_jobs`.

## Deployment result

`pnpm deploy:all:production` built once and deployed all 18 targets in the
documented dependency order. All 18 succeeded and none exhausted the retry
policy. The affected and supporting production versions were:

| Worker | Cloudflare version |
| --- | --- |
| `polaris-guideline` | `216ed9cb-56a1-4f74-8b38-1e1900ff9a4f` |
| `polaris-deep-search` | `3401e4cc-7c3a-43f4-ba3f-5a0551b8c4ac` |
| `polaris-ai` | `d739167b-8fb3-4d7a-aafc-668e292340f7` |
| `polaris-doc` | `d27a4e88-eeaa-4f97-bc26-1944cffdd9be` |
| `polaris-second-opinion` | `e390480c-8dc9-4daa-ab90-435172b23626` |
| `polaris-app` | `61c4174a-0ef9-42f7-98a5-a7067bf2032f` |
| `polaris-payments` | `a2a703e3-7b8f-47d8-be04-24d145441e5a` |
| `polaris-notifications` | `a48e4c50-990d-4fe9-85e4-3b522bd6a602` (post-audit hotfix) |
| `polaris-pdf` | `a8f27ebd-5fc1-41a5-ae09-8eed5064b427` |
| `polaris-pro-reports` | `f1490a02-3389-44e2-b830-59eefc9ba2d3` |
| `polaris-gemini-proxy` | `a246aceb-2b83-499c-bd99-64903e75f45d` |
| `polaris-trial-matcher` | `e4c951d2-9718-4597-868d-0e3dd0b19aaf` |
| `polaris-payouts` | `d63e355a-70cf-4b20-b674-6f786d668697` |
| `polaris-cohort-matcher` | `7d28a115-0178-486a-ade2-0517af52d89e` |
| `polaris-campaign-exports` | `1b192ba7-1041-4589-95d3-46cac3f52564` |
| `polaris-molecular-tumor-board` | `45a36df2-564f-4704-8fe3-aeeb59d16298` |
| `polaris-cleanup` | `3c79fb06-1d05-47cf-8d98-a1d59882d415` |
| `polaris-analytics` | `b58338e2-fcf9-4525-baa1-f5af9affa699` |

Deployment output confirmed the new one-minute schedule and self-producer
binding on AI, guideline, second opinion, trial matcher, Deep Search,
professional reports, campaign exports, and Molecular Tumor Board. The main
app also exposes its one-minute recovery schedule. Version and deployment
inventory confirmed the notification hotfix serving 100% of traffic at
`2026-08-30T11:05:39Z`.

## Production smoke checks

| Path | Observed |
| --- | --- |
| `/` | HTTP 200 |
| `/auth/sign-in` | HTTP 200 |
| `/dashboard/reports` without session | HTTP 401 |
| `/admin/operations` without session | HTTP 401 |
| `polaris-deep-search` `/health` | HTTP 200 |

No production patient credential or clinical payload was used during smoke
verification.

## Durable-state verification and remediation

The read-only post-deploy queries returned:

| Check | Result |
| --- | --- |
| Canonical LLM jobs queued without acknowledgement for more than 90 seconds | 0 |
| Campaign exports queued without acknowledgement for more than 90 seconds | 0 |
| Document jobs queued without acknowledgement beyond the recovery window | 0 |
| Non-null LLM dispatch errors other than `queue_send_failed` | 0 |
| Non-null campaign dispatch errors other than `queue_send_failed` | 0 |
| Due reminder deliveries awaiting dispatch | 0 |

The terminal-state dry-run found one legacy guideline job still marked queued
even though its referenced analysis result was completed. Status, attempt,
result identity, and timestamps were reviewed without selecting clinical
content. The guarded reconciliation updated exactly one row; the repeated
dry-run returned no candidates.

The email audit initially found three due retries below the cap and one older
pending row already above the cap. The latter revealed that the processor's
outer selector prevented its existing terminal guard from running. The
selector was corrected and regression-tested before the notification Worker
hotfix. The `2026-08-30T11:15Z` production cron moved the exhausted row to
`failed`; the three eligible rows also reached terminal retry count 3 after
their send attempts failed. At `11:16:14Z`, aggregate verification returned
zero exhausted pending emails, zero due retryable emails, zero expired
processing leases, and zero due reminder deliveries. No recipient, subject,
message body, or clinical payload was selected during this audit.

## Rollback

Worker rollback should promote the immediately preceding compatible version
for the affected target. Do not reverse migrations `0057` or `0058`: they are
additive, old code ignores the columns, and destructive schema rollback is not
required. Preserve durable job, payment, and queue state during any forward
fix or Worker rollback.
