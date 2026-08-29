# UX remediation validation — 2026-08-30

## Scope

This validation covers the Polaris capability, route, public/auth, settings,
upload, admin, accessibility, localization, RTL, and performance remediation.
The implementation preserves existing clinical algorithms and deep-link report
routes while replacing shallow caregiver authorization with the patient-
workspace capability policy.

## Verified behavior

- Legacy unconfirmed Manage relationships resolve as View. Confirmed Manage,
  patient self, verified professionals, proxy owners, and administrators use
  one serializable capability model and billing-owner result.
- Resource endpoints for documents, messages, tasks, reports, polling, Trial
  Candidate Assessments, exports, and clinical reviews require explicit
  capabilities. View caregivers cannot mutate message read state, archive or
  delete messages, create tasks, distribute reports, or append clinical review
  events.
- Canonical patient/caregiver task and message routes preserve queries;
  patient-scoped messages remain inside the caregiver workspace. Billing,
  notification, and settings compatibility routes preserve bookmarks and
  return URLs.
- Shared Professional Tools require verified family-doctor or oncologist
  membership plus confirmed Manage or proxy ownership, and charge the
  initiating clinician.
- Public and static pages use one responsive shell. Signup, sign-in, forgot-
  password, and reset-password flows have server actions and durable states.
- Upload completion exposes an opaque reference and timestamp, never a patient
  or document-detail URL.
- Authenticated/public shells own one focusable main landmark. Embedded patient
  workspace reports use child headings. Browser confirms/prompts are removed,
  Help uses semantic disclosures, research tabs use roving focus, and reduced
  motion and logical RTL utilities are guarded.
- Link text uses a separate token with measured contrast of 6.75:1 in light
  mode and 8.01:1 in dark mode. Public extraction and trial language avoids
  unsupported accuracy or eligibility claims across every supported locale.
- PHI-safe `patient_workspace.capability` metrics contain policy dimensions but
  no patient or actor identifiers.

## Executed gates

| Gate | Result |
| --- | --- |
| `pnpm lint` | Passed |
| `pnpm test` | 404 files passed; 2 skipped; 2,547 tests passed; 3 skipped |
| `pnpm clinical-safety:gate` | 5 tests passed |
| `pnpm security:repo-hygiene` | Passed; 1,932 tracked files scanned |
| `pnpm security:dependencies` | Passed; no known production vulnerabilities |
| `pnpm build` | Passed without ineffective dynamic-import warnings |
| `pnpm perf:route-budgets` | Passed all strict and regression budgets |
| `git diff --check` | Passed |

The test suite uses a serialized fork pool. This avoids the native V8/sql.js
thread-isolation crash and prevents the two bundle-smoke builds from competing
past their existing timeout; no timeout was increased.

## Recorded route measurements

| Route profile | JS files | JS gzip | CSS gzip |
| --- | ---: | ---: | ---: |
| Assistant | 69 | 212.8 KiB | 32.0 KiB |
| Public | 56 | 186.6 KiB | 32.0 KiB |
| Patient | 76 | 207.5 KiB | 32.0 KiB |
| Caregiver | 90 | 249.2 KiB | 32.0 KiB |
| Report | 106 | 261.9 KiB | 32.0 KiB |
| Admin | 74 | 215.2 KiB | 32.0 KiB |

Assistant retains the absolute 90-file, 220-KiB JavaScript, and 32-KiB CSS
ceilings. The other representative routes enforce a five-percent regression
limit from their recorded baselines.

## Rollout status

This local validation did not mutate staging or production. Production was
subsequently deployed under the separate
[production deployment record](production-ux-remediation-deployment-2026-08-30.md).
That release applied migration `0056`, deployed all Workers, found no legacy
relationships in the report-only reconfirmation inventory, and retained both
capability flags as disabled.

The release operator must still follow the remaining steps in
[the caregiver Manage rollout runbook](../operations/caregiver-manage-rollout.md):

1. complete seeded persona, keyboard, accessibility, and Arabic RTL acceptance
   in staging;
2. review whether any staging notification backfill is required;
3. record acceptance against the immutable staging version;
4. activate production Manage and verify it under monitoring; and
5. activate professional workflows separately and verify clinician billing.

These activation steps require live Cloudflare authority and human acceptance;
they are not implied by the local green gates or the safe schema deployment.

The Playwright + axe harness is committed and type-checked, but was not run
against a live deployment in this local validation. Configure the authorized
staging URL as `PLAYWRIGHT_BASE_URL` to activate the conditional CI browser
gate at all four target viewport widths.
