# Explore status consistency — production release

Code commit: `d5991a5f`, pushed to `origin/main`.

## Cause and change

Managed-patient Explore read only caregiver-audience guideline artifacts, while
the guideline page could show patient-audience Case Refresh reports. A newer
refresh containing only genomics left the guidance card using that empty
fallback. It incorrectly displayed Pending despite an available completed
report. Separately, tools with no jobs used the Pending label.

Explore and its authorized polling endpoint now read both guideline audiences
in the viewer's language. Empty tools use a neutral Not started badge in all
sixteen locales. The progress notice names active tools; executing analyses use
Analyzing rather than Preparing. Partial-family refreshes preserve the latest
statuses of families outside that refresh.

Two red regressions demonstrated empty tools showing five Pending labels and
a patient-audience completed report resolving to not_started under the combined
scope. They now pass. Additional coverage verifies completed guidance during a
genomics-only refresh and polling authorization/language for both audiences.

## Verification

- Clean managed checkout, frozen install, lint, typecheck, locale checks, module-size check, production build and deployment graph check passed.
- Focused status/polling suite: 30 tests passed.
- Full suite: 441 files / 2,919 tests passed, 2 files / 3 tests skipped; one old route assertion still expected caregiver-only scope. After correcting that expectation, both affected route test files passed all 9 tests in the final clean checkout. No production code changed after the full run.
- No local `.dev.vars`; required secret names verified remotely across all 17 targets under the documented exception.
- Intentional app-only deployment through `pnpm run deploy`: Worker interfaces, schema, queues, configuration and secrets are unchanged.
- `polaris-app` version `36e09748-7ccc-40fa-9a88-b83f3057bc14` independently verified at 100% traffic.
- Public/sign-in HTTP checks returned 200; unauthenticated dashboard and managed Explore returned 401.
- Both live Explore JavaScript assets matched the tested build by SHA-256.
- Production Chrome showed care guidance, second opinion and genomics Complete; Research Not started; no Processing indicator. The trial job genuinely failed with provider_failure after three attempts and remains visible as Failed. No job retries or clinical decisions were submitted.
- Local receipts and screenshot: `.scratch/explore-status-release-2026-10-11/`.

The failure was a read-model inconsistency. Keeping report availability and
polling audience scope aligned prevents this class of false pending status;
job failure and absence of a job must remain separate presentation states.
