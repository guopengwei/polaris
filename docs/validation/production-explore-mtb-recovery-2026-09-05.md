# Explore molecular tumor board recovery — 2026-09-05

Production target: polaris.dpath.ai. Runtime commit:
`c46f09c5b5eef17fc5d499c9412b4085c7dc54b9`.
Deployed source also includes test-only clock stabilization commit
`a27e8002769a70256be2e8278d6c9fd14d02d2d4`.
Initial workflow: https://github.com/guopengwei/polaris/actions/runs/33997639177
stopped before deployment: 2,624 tests passed and one document-recovery test
expected 1,800 seconds after the live clock had advanced, returning 1,799.
Pinned that test's Date clock; all seven tests in the affected/new files passed.
Replacement workflow: https://github.com/guopengwei/polaris/actions/runs/33998552802.

## Reproduction and cause

The latest refresh had four completed items and a planned molecular tumor
board item with no canonical job. A completed molecular tumor board report
belonged to an earlier refresh and remained readable on the report page.
The molecular tumor board owner task used a globally unique content hash as
its execution key. A newer refresh with unchanged pathology/genomics inputs
therefore collided with the prior task. Failed dispatches retained admission
leases, reducing available capacity for other refreshes.

The parent reducer also mapped completed siblings plus capacity-blocked work
back to planned. Separately, Explore used its submission label ("starting")
whenever the run-all button was disabled, including the entire active run.

## Change and verification

Use the refresh item and execution generation for the owner task identity,
matching the canonical job. Preserve the report content hash and old rows.
Keep a partially executed refresh in progress while remaining work waits.
No schema, binding, secret, provider, or clinical release-contract change.

Local: 19 focused tests passed; three new regression cases cover repeat
inputs across refreshes, replacement of failed execution, and progress during
capacity blocking. Biome, locale checks, D1 write rules, module size, typecheck,
build, deployment discovery, and commit hooks passed. The initial typecheck
caught test-only typing errors; corrected and rechecked before commit.
Local `.dev.vars` still fails the pre-existing manifest check (including
`PROXY_API_TOKEN`); it is not used by the clean CI deployment. No secrets were
copied or rotated. Read-only Case Refresh secret inventory returned no secrets;
this Worker requires none.

## App-only follow-up

Production browser verification exposed the independent button-label issue.
Commit `34045536712fff6e58f950a00b62d081e798a749` uses the existing localized
processing label for ongoing work and reserves starting for submission.
The route regression failed before the fix; all 15 Explore/status/action tests
passed afterward, as did lint, typecheck, build, and commit hooks.
`pnpm run deploy` deployed only the built main app, with all Worker interfaces,
bindings, queues, and schema unchanged, as permitted by the deployment runbook.
Main app version: `c5b7da18-56e8-4a57-9532-d96d4de04c49`.

## Production validation

The full production workflow passed 2,625 tests across 423 files (three tests
and two files skipped) and deployed all 19 Workers. Relevant versions:
- Case Refresh: `65222d9b-9eee-4bc3-8860-5f2839de542d`, confirmed at 100%.
- Molecular tumor board: `feca658c-797d-4c8b-a9be-657c137cf354`.
- Main app before the label-only follow-up:
  `54d70c85-1b47-452b-8835-287885d1ce60`.

The connected browser held a caregiver session. Initial standard managed-patient run-all requests returned the existing
refresh without a payment request, but inspection showed that `queueEnqueuedAt`
suppressed another admission event. They were no-ops for admission. Snapshot
and release equality were checked before each request.

Commit `bf35e0847488cb0285dd2b4bd8b4345171633a3c` fixes that explicit retry path:
a new user/operator request may wake pending items on the same active refresh,
without creating a run or payment. Original-key duplicates, operator pauses,
and already queued work retain their guards. The failing regression received
no queue message before the fix; all 48 related tests passed afterward, plus
lint, typecheck, build, and commit hooks. The main app was redeployed through
`pnpm run deploy` as version `71110c22-a452-4b25-b6e3-7cce39e7a200`.
Analysis Worker code and interfaces did not change in this app-only follow-up.
No direct D1 writes, manual queue payloads, or job/payment resets were used.
The earlier blocked molecular tumor board refresh for the reported patient
completed automatically with a PDF after the Worker rollout.

The corrected wake-up path admitted the latest pending item as canonical job
`258943e7-54c9-4cd8-8cc5-ef843176847a`, retaining the original refresh and
zero-credit upgrade payment. The obsolete attempts remain historical.
Verified on 2026-09-06 at approximately 00:44 UTC (the original incident and
work started on September 5):

- The latest refresh and all five items/canonical jobs are completed.
- Its molecular tumor board projection is `current`, points to the new report,
  and has both a nonempty report and a PDF. The admission lease is released.
- The original `free_upgrade` payment is linked to the new canonical job with
  `credits_charged = 0`; the patient still has the same three refresh rows.
- Chrome shows the molecular tumor board card as `已完成`, no `启动中…` or queued
  label for it, and an enabled `运行全部` button. The report page returns HTTP 200
  and includes the latest report ID. The browser assertion accepts both
  existing completion translations (`完成` in the run adapter and `已完成` on the
  report card), and requires the starting/queued states to be absent.
- The clinical release pointer remains
  `release-7ebf7755c87f797e38c6360347584d3d`, revision 4.

This verifies the reported patient's latest refresh. Other patients' molecular
tumor board backlog continues under normal capacity limits; this record does
not claim that every historical or newly failing job across the service has
been recovered.
