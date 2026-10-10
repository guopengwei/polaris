# Merged clinical date headers and correction — production release

Code commit: `12557411`, pushed to `origin/main`.

## Diagnosis and scope

New uploads exposed another OCR table shape: a report-time header merged with
a result or reference-value header. The previous column-aware implementation
rejected these dates. Both affected blood-report source texts now resolve to
`2025-09-16`. The regression suite covers merged labels across languages and
continues to reject birth, receipt, historical and conflicting date roles.

Three separately uploaded molecular-report pages have only a received date in
their extracted text. Inspection of the first original image confirmed its
date is explicitly a received date. Another page carries the report date.
These independent records cannot safely borrow dates automatically; uploading
the pages as one multi-page report supplies their shared source context.

The extraction prompt no longer requires an invented primary timeline event
on reference-only or administrative pages. When a source has a clear clinical
date but extracted facts lack supported dates, extraction now makes at most
one date-only correction request per chunk. Corrections require verbatim source
quotes and recognized source dates, pass the existing date validation again,
and cannot alter findings, values or already supported dates. Records without
sufficient evidence still require review. Count-only diagnostics persist before
an unsuccessful extraction is held for manual review.

No migration, secret rotation, Wrangler configuration or clinical release-gate
change is included. The release uses a clean managed checkout, excluding the
unrelated root-shell edits in the primary workspace.

## Verification

- Frozen-lockfile installation, lint, typechecking and production build passed.
- Full suite: **437 files passed, 2 skipped; 2,871 tests passed, 3 skipped**.
  No retries or timeout changes were needed.
- Date regressions include 52 table-date cases, nine provider-boundary correction
  cases, and a Worker queue integration test for persisted date diagnostics.
- Deployment-order dry run covered 19 targets; Wrangler dry-run packaging
  passed for the document Worker and built application.
- No local `.dev.vars` was present. The documented exception was used:
  read-only inventory found every required secret name across all 17 targets
  in `WORKER_SECRETS`. No secret values were copied locally.
- Root client asset remained `root-CpuRSxbH.js`, confirming unrelated root-shell
  changes were excluded.

## Deployment and live checks

`pnpm run deploy:all:production --skip-build` completed all 19 targets with
zero failures. Production used top-level Wrangler configuration.
Deployment timestamps span 2026-10-10T04:01:10.757313Z through 2026-10-10T04:04:54.735103Z.
A separate Cloudflare inventory verified every expected immutable version at
100%. The live document Worker source contains the merged-header helper,
date-only correction prompt and correction counters. Its health endpoint
returned HTTP 200. Public and sign-in pages returned 200; unauthenticated
workspace and managed-document requests returned 401.

| Worker | Version at 100% |
| --- | --- |
| `polaris-ai` | `f6243c2a-b140-4319-adac-f09ceb75885e` |
| `polaris-analytics` | `5e78f815-4c9e-41be-808b-34365f73edb3` |
| `polaris-app` | `b7238e0c-6816-4763-94f7-f8cad7a1cecf` |
| `polaris-campaign-exports` | `99988e64-86a8-4acf-9f04-6f7063a63aa7` |
| `polaris-case-refresh` | `b873cf6f-7ada-44b2-bd3d-8eca08c4a53b` |
| `polaris-cleanup` | `c2967741-d21f-4f27-86c7-f01fa3aebd57` |
| `polaris-cohort-matcher` | `65910d39-545b-47b2-a9f9-b5cd7f9c6575` |
| `polaris-deep-search` | `99bc85d3-05cc-4e9a-bf41-6fa95049b942` |
| `polaris-doc` | `c452edcd-c98c-4b5f-9c10-acc5c5e40efb` |
| `polaris-gemini-proxy` | `c5d962c2-637b-4d7d-b1b6-ce8c81a9eadb` |
| `polaris-guideline` | `c30967d1-a48b-4eed-b831-436b1aa0340c` |
| `polaris-molecular-tumor-board` | `c41e01a2-47d8-407b-85c5-8c744e0f3cd8` |
| `polaris-notifications` | `572dc37d-7af9-45a2-a31a-aeefa90cbd18` |
| `polaris-payments` | `36e23e77-6dec-4536-b17b-5922cbdaf3ed` |
| `polaris-payouts` | `d41969b0-4081-45b7-bc26-fd0c1bbe26f2` |
| `polaris-pdf` | `d0468d22-931d-452a-b640-f584b83e4dc6` |
| `polaris-pro-reports` | `ebd1aafd-46f5-40c8-97c2-2fa938f5961d` |
| `polaris-second-opinion` | `fa782ca2-f7ff-4a35-a6aa-64564acbf551` |
| `polaris-trial-matcher` | `7bdd3af4-40c3-4130-b307-63f3979a2492` |

Logs are retained in `.scratch/merged-date-release-2026-10-09/`.

Existing patient records and stored manual-review outcomes were not changed.
Source replay and mocked provider tests are not provider-backed reprocessing.
Temporary patient source excerpts and the inspected original image were removed.
