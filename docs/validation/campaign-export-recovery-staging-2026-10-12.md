# Campaign export recovery — staging, October 12, 2026

## Cause and fix

The one-minute cron on `polaris-campaign-exports-staging` repeatedly threw
`campaign_export_dispatch_target_invalid`. Read-only staging D1 inspection
found exactly one pending dispatch: `campexport_002`, the legacy demo fixture
from `app/lib/database/seed.sql`. It was queued with a null payload and zero
dispatch attempts. Migration 0058 adds nullable durable payloads without
backfilling older jobs. The recovery scan selected this row on every run;
dispatch rejected it and aborted the batch.

The regression test reproduced the same exception through the actual scheduled
handler before the fix. Recovery now conditionally marks missing or malformed
payloads failed with `QUEUE_PAYLOAD_INVALID` and `queue_payload_invalid`, retains
the original payload, and continues through valid jobs. It does not reconstruct
patient identity or export scope. Jobs claimed, canceled, or deleted after the
scan are skipped. The failure write checks that status, enqueue timestamp, and
payload still match, so it cannot overwrite a concurrent transition.

## Release scope

- Target: `polaris-campaign-exports-staging`, account
  `e088ff4cfbabbcf4f331f420b459d417`.
- Database: `polaris-staging-db` (`f4633917-94b2-44f1-b162-2be74bef6a12`).
- Previous version: `feb7bd0a-0cc5-4d94-9e27-c44b64466c88`.
- Deployed version: `b10fcdd2-dcf8-476f-81c8-307bb73d3cd6`.
- Source commit: `1681ccb7` on `codex/campaign-export-recovery`, based on
  `8ba71180`, built in an isolated managed checkout.
- Focused export Worker release; production is outside this deployment.
- No schema, binding, queue contract, secret, or release-gate changes.
- Local `.dev.vars` is absent in the release checkout. The documented release
  exception applies: the export Worker requires no secrets in
  `WORKER_SECRETS`, and read-only staging secret inventory returned an empty
  list. No local secret file was created.
- Wrangler's warning about staging `send_email` is expected: staging
  intentionally omits the outbound email binding.

## Verification

- All 12 focused campaign export tests passed, covering invalid payloads,
  retained safe diagnostics, subsequent cron runs, valid work behind an invalid
  row, concurrent claim/cancel/delete, completion, consent revocation, and
  dead-letter handling.
- Lint, TypeScript, D1 write-model checks, repository hygiene and commit hooks
  passed. Existing unrelated lint warnings remain.
- App build, staging graph deployment plan, and staging export Worker packaging
  dry run passed with Wrangler 4.125.0.
- The live pre-deployment tail reproduced the reported exception on the
  previous Worker version.
- Full test run: 445 files passed, two skipped, and 2,980 tests passed. The
  unrelated `document-recovery.worker.test.ts` suite hit its 10-second setup
  timeout during this run; all four of its tests passed on an isolated rerun
  in 2.17 seconds. No application change was needed for that timeout.

## Deployment

Deployed the clean source commit with:

```bash
pnpm exec wrangler deploy --config wrangler.exports.jsonc --env staging \
  --message 'Fix invalid legacy campaign export recovery (1681ccb7)'
```

The returned deployment confirms the one-minute schedule and staging queue
producer/consumer. The local host's pnpm wrapper required
`pnpm_config_verify_deps_before_run=false` to use the existing installed
dependencies without triggering an automatic reinstall.

## Live verification

The first observed cron on the deployed version, scheduled at
`2026-10-12T08:13:18Z`, returned `outcome: ok` with no exceptions. Read-only D1
verification then showed:

- `campexport_002`: `failed`, `error_code = QUEUE_PAYLOAD_INVALID`,
  `last_dispatch_error = queue_payload_invalid`;
- completion/update timestamp: `1791792798`;
- payload still null, dispatch attempts still zero, and enqueue timestamp
  still null, confirming no invented request was sent; and
- zero queued exports older than 30 seconds without an enqueue timestamp.

The owning scheduled Worker performed the state transition. No direct remote
D1 write, queue replay, export generation, or production deployment was used.

The deployment uses the repository's installed Wrangler and its explicit
staging configuration, following the
[Cloudflare Worker command reference](https://developers.cloudflare.com/workers/wrangler/commands/workers/).
