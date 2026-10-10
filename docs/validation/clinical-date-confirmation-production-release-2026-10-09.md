# Clinical date confirmation — production release

Code commit: `8fe88578`, pushed to `origin/main`.

## Cause and change

The missing-clinical-dates action opened the general record-review editor.
Diagnoses, treatments and medications were optional, but the required Reason
field caused the generic “Complete the required fields” message. Worse, a
whole-record submission could confirm an empty set of extracted facts instead
of recovering the omitted dated observations.

A dedicated date-only decision now asks for a valid calendar date and explicit
confirmation that it applies to all undated results and events in the record.
It hides unrelated clinical editors and the general-review Reason field.
The copy is available in all 16 supported locales. Saving for later remains
available when the date or its scope is uncertain.

The accepted decision claims the current document revision and queues one free,
idempotent recovery job. It does not immediately mark the record ready or
replace its extracted facts. The document worker accepts the manual date only
for that decision's matching patient, document and recovery job; dates already
supported by the source retain their provenance. Ordinary extraction retains
its source-validation rules.

Focused tests cover the date-only UI and payload, calendar/scope validation,
authorization, stale revisions, duplicate submissions, zero-cost recovery,
job-specific authority and preservation of source-backed dates.

## Release verification

- Frozen-lockfile install, lint, typechecking, production build, graph dry run,
  and application/document Worker packaging passed from a clean managed checkout.
- Full suite: **438 files passed, 2 skipped; 2,876 tests passed, 3 skipped**.
- No local `.dev.vars` was present. The documented release exception was used:
  all required secret names were verified across 17 targets, without copying values.
- All 19 production Workers deployed successfully; independent Cloudflare
  inventory confirmed the expected versions at 100% traffic.
- No migrations, secrets or Wrangler configuration changed.
- Public/sign-in and document health returned 200; unauthenticated dashboard
  and managed-document requests returned 401.
- The deployed document Worker contains the scoped date-confirmation logic.
- Chrome verified the affected record's panel has one date field and one scope
  checkbox, with no diagnosis, treatment, medication or Reason inputs. No date
  was submitted and no patient recovery job was triggered during verification.
- Screenshot and logs remain local in
  `.scratch/date-confirmation-release-2026-10-09/`; unrelated working changes
  were excluded from the release.

| Worker | Version at 100% |
| --- | --- |
| `polaris-ai` | `67e85d13-9e75-42a6-82d4-32410f7ee975` |
| `polaris-analytics` | `f95d6ff5-fe78-47d0-9850-b92ba8bf8989` |
| `polaris-app` | `34df222f-d385-4877-a976-38c1c6d3aeed` |
| `polaris-campaign-exports` | `6357238f-c43a-43e1-b84b-e83907b3754c` |
| `polaris-case-refresh` | `bec0e112-9dea-4d14-ab72-6989b0226bcb` |
| `polaris-cleanup` | `9e3d9971-e40c-4c2a-a0d9-b12f920fdc30` |
| `polaris-cohort-matcher` | `738ed356-3d10-4cd6-b99f-82a988296d10` |
| `polaris-deep-search` | `854ea972-57d3-4a1b-b923-88b1d11e0691` |
| `polaris-doc` | `7eff8ec6-1e71-422a-8118-44b28da3bc30` |
| `polaris-gemini-proxy` | `70285157-c7b6-42d3-8491-6fee7f19fe98` |
| `polaris-guideline` | `b950d654-51d8-43c9-a1ce-1fc1458e1653` |
| `polaris-molecular-tumor-board` | `687ac855-bafc-4903-afda-c4b0306a9a51` |
| `polaris-notifications` | `e758e121-8a31-4af5-a847-e9a239830aeb` |
| `polaris-payments` | `b439f4d0-a91f-4d2a-a2f1-827305944753` |
| `polaris-payouts` | `9a616eed-3b79-47fb-bafe-3d90db4bbd76` |
| `polaris-pdf` | `e5e19343-49f1-414d-ae9c-e5869e139d16` |
| `polaris-pro-reports` | `46682630-470e-4cc2-a368-5875bb23fa4f` |
| `polaris-second-opinion` | `5adef3a3-a72d-4257-bb74-88fae0b7cd33` |
| `polaris-trial-matcher` | `04391551-1f27-4294-877f-0de754cc1561` |
