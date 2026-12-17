# Clinical workflow integration on December 16, 2026

Seven pull requests merged into `main`. [Verify](https://github.com/guopengwei/polaris/actions/runs/49950986389)
passed on [`ca0ea3eb`](https://github.com/guopengwei/polaris/commit/ca0ea3eb9cbe934e385b4eed9b66d1280ac92bab).
The merge and verification left deployed Workers, remote D1 databases and
clinical activation pointers unchanged.

## What changed

| Pull requests | Changes |
| --- | --- |
| [#108](https://github.com/guopengwei/polaris/pull/108) | Preserves upload drafts across same-patient refreshes, guards against duplicate submissions and limits background work. |
| [#110](https://github.com/guopengwei/polaris/pull/110) | Preserves usable clinical evidence, separates renewed caregiver grants from their history, tracks PDF ownership and improves recovery for interrupted jobs, releases and payments. |
| [#104](https://github.com/guopengwei/polaris/pull/104) | Updates the release workflow to `actions/download-artifact` v8. |
| [#100](https://github.com/guopengwei/polaris/pull/100), [#106](https://github.com/guopengwei/polaris/pull/106), [#107](https://github.com/guopengwei/polaris/pull/107) | Update React Query Devtools, jsdom and sql.js. The migration test cache still uses the installed sql.js version. |
| [#109](https://github.com/guopengwei/polaris/pull/109) | Updates 30 production dependencies and adjusts client bundles to stay within the existing route budgets. |

## Verification

- [Hosted tests](https://github.com/guopengwei/polaris/actions/runs/49950986389/job/153962807628)
  passed 3,772 tests across 566 files, with three tests skipped. Lint,
  typechecking, repository hygiene and the production dependency audit passed.
- The [production build](https://github.com/guopengwei/polaris/actions/runs/49950986389/job/153962808085)
  passed all six route budgets. Assistant had the largest initial compressed
  JavaScript payload at 219.4 KiB against a 220 KiB limit.
- A local Chromium check loaded all 183 route modules and the six measured
  route chains with network requests mocked. It covered module loading only.
- A focused local rerun passed 121 tests in 14 files. These covered migrations,
  account deletion, upload drafts, caregiver access, clinical extraction,
  Case Refresh and release checks. The [schema check](../operations/database.md#reviewed-differences-at-migration-0105)
  found 132 tables, 86 triggers, the six known differences and no foreign key
  violations.

## Before release

1. Review [migrations 0101–0105](../operations/database.md#workflow-and-report-migrations)
   for each environment. Pause PDF publication and drain old writers before
   applying 0105.
2. Prepare [fresh synthetic fixtures](../development/testing-and-quality.md#release-attention-fixtures)
   for the exact commit being released. A full release requires all 68
   staging browser checks after deployment. The push workflow skipped them.
3. Follow the [release procedure](../operations/deployment.md#case-refresh-release-preparation-and-cutover)
   and record the deployed versions and any clinical activation separately.
