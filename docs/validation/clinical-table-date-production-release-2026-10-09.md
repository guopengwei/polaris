# Clinical table dates and review status — production release

Release date: 2026-10-09 (America/Los_Angeles). Deployments completed between
17:49 and 17:52 PDT (2026-10-10 00:49–00:52 UTC).

## Scope and source

Code commit: `87532b148f5545282351246d9db7bfcb7402da44`, pushed to `origin/main`.
A newly uploaded blood report contained compact dates under a Chinese
report-time column. Validation recognized inline labels but did not associate
table cells with their headers, so even a correctly supplied model date lost
its source evidence. This release adds column-aware Markdown table evidence,
retains international parsing and exclusions, and leaves conflicting document
dates unresolved. Recognized receipt dates remain administrative evidence.

A ready appendix contained only a received date and no omitted dated facts.
Its optional “Set date” control now uses neutral styling. Manual-review
documents retain the warning and guided review link. Processing-status changes
also revalidate workspace loaders so an initially empty Needs attention count
can discover a new document issue.

See [Clinical date handling](../reference/clinical-date-handling.md) and
[Needs attention](../architecture/patient-actions.md) for the current contracts.

The release used a clean managed checkout of the code commit. Unrelated
root-shell/UI edits in the primary checkout were excluded; the root client
asset retained its previous hash. No migrations, secret rotations, Wrangler
configuration edits or release-gate changes were required.

## Verification

- Frozen-lockfile install, `pnpm lint`, typechecking and `pnpm build` passed.
  Biome retained 66 existing warnings and two informational diagnostics.
- Eight focused suites passed 593 tests, including 40 table-date cases,
  international formats, date provenance, optional-date styling and a real
  React Router parent-loader regression for an attention count starting at zero.
- Full `pnpm test --silent`: 434 files passed, two skipped, and one existing
  locale allowlist audit timed out against its 20-second limit. 2,848 tests
  passed, one timed out, and three were skipped. The unchanged suite passed all
  three tests on a focused `pnpm exec vitest run
  tests/i18n-runtime-coverage.test.ts --silent` retry; its allowlist audit took
  1.334 seconds. Across the full run and focused retry, all 2,849 applicable
  tests passed. No timeout or test configuration was changed.
- Replaying the affected record's full extracted text with a correctly dated
  synthetic lab payload resolved `2025-09-16` and retained that lab with no
  date omissions. The appendix's received date remained excluded. This checks
  source validation; it is not a new provider-backed extraction.
- The actual date and review-link components were inspected with synthetic
  records in the browser, including a dark, RTL, large-text mobile fixture.
  Screenshots are retained with the local release evidence.
- Deployment-order dry run listed all 19 targets. Wrangler dry-run packaging
  passed for the document Worker and built main application.

`pnpm env:check` reported the absent local `.dev.vars`. The deployment guide's
missing-local-file exception was used: read-only inventories contained every
required secret name for all 17 targets in `WORKER_SECRETS`. No secret values
were copied locally.

## Deployment and live checks

`pnpm run deploy:all:production --skip-build` deployed all 19 Workers with zero
terminal failures. A separate Cloudflare deployment inventory verified every
expected version below at 100%.

The live document Worker returned HTTP 200 and `status: ok`. Its deployed
script contains the table-context helper and receipt-date exclusion. The live
`inline-document-date-DfJaZAzu.js` asset returned HTTP 200 and matched the
verified build's SHA-256 digest. Public and sign-in pages returned 200;
unauthenticated dashboard, managed-document and extracted-text requests
returned 401.

Existing patient records and stored manual-review results were not changed.
Deploying source validation does not reprocess prior extractions or confirm
clinical facts. No production upload, provider call or patient review action
was performed during release verification.

## Active immutable versions

| Worker | Version at 100% |
| --- | --- |
| `polaris-ai` | `23925b5f-470a-4266-9247-91e25761540e` |
| `polaris-analytics` | `88686265-ae62-435a-a7cb-7d9b918a48dc` |
| `polaris-app` | `64f91b84-9917-4c5e-927e-9b4683dfe6f5` |
| `polaris-campaign-exports` | `e7588e57-cccf-4507-815c-1806f98c6c45` |
| `polaris-case-refresh` | `9e19b92c-886c-4075-9610-18257667e62b` |
| `polaris-cleanup` | `9e440fcb-8690-40bf-a161-db7399b1fab0` |
| `polaris-cohort-matcher` | `e4fc10e3-2ede-4461-b5d2-7a2d3990fc28` |
| `polaris-deep-search` | `9da26db5-7ea8-468d-b01d-3aab03397667` |
| `polaris-doc` | `86bed8e8-c740-4408-8092-3de8ee812058` |
| `polaris-gemini-proxy` | `e8b5368d-74d7-464f-aeff-156e1df36eb5` |
| `polaris-guideline` | `ab984246-bfa5-423b-a272-28d6ce2b6cd6` |
| `polaris-molecular-tumor-board` | `fce04cf6-2d82-49a0-a1ba-d1f0adb7e955` |
| `polaris-notifications` | `a4afac5d-de8f-4a1f-bed0-7f56c12548cd` |
| `polaris-payments` | `39d9f20e-2c57-4e6a-90f3-17704d3acc7d` |
| `polaris-payouts` | `d2f028d0-4ba3-4bf6-a3b3-f7ca57aaa7eb` |
| `polaris-pdf` | `be95e4bb-ef31-4eb9-a842-ee04e41878b3` |
| `polaris-pro-reports` | `e6d6ec21-bd87-4833-bc85-b652fc94b4c1` |
| `polaris-second-opinion` | `d945df28-da74-43e4-8253-3a2b1cbf3221` |
| `polaris-trial-matcher` | `4b972ddf-228c-434c-b7b6-e66efdd7399f` |

Logs and JSON receipts are retained in
`.scratch/clinical-table-date-release-2026-10-09/`; component screenshots are in
`.scratch/table-date-ui/` in the primary checkout. Temporary source excerpts and
the UI harness source were removed after verification.
