# Automatic guideline selection — production release

Code commit: `c7273080`, pushed to `origin/main`.

## Behavior

Case Refresh uses the LLM recommendation automatically when its confidence is
at least 0.85 and it leads the next different guideline by at least 0.10.
Recommendations must match the current snapshot and language. Existing explicit
manual choices remain authoritative. Confidence is a model relevance estimate,
not a calibrated probability. Low-confidence, competing, and unsupported matches
require manual selection; provider failures remain service errors.

The condition-to-catalog shortcut no longer manufactures confidence 1.0.
The model receives the mapping as a hint and must evaluate the record. Case
Refresh requests up to three alternatives. Automatic selection provenance is
retained in the analysis job payload. Existing selection-only reviews can resume
through the regular scheduled admission path when a current result is decisive.
Managed-patient and support views include both report audiences and poll both.
Manual fallback remains available when the model returns no supported match.

## Verification and rollout

- Clean checkout: frozen install, lint, typecheck, build and deployment graph check passed.
- Full suite before the catalog-only bundling correction: 442 files passed, 2 skipped; 2,916 tests passed, 3 skipped.
- Final catalog parity, selection, resumption and review regression suite: 32 tests passed.
- Legacy review compatibility regression: 6 tests passed, including records with no item terminal reason. Resumption uses the authoritative review-task reason.
- Final application build and actual refresh Worker Wrangler bundle dry run passed.
- No local `.dev.vars`; required secret names verified across all 17 targets using the documented remote-inventory exception.
- No migrations, secrets, release flags or Wrangler configuration changed.
- Initial deployment stopped after nine Workers because the refresh Worker imported Markdown without a loader. Catalog identifiers were separated into a lightweight index and both selection and review details now use it. The complete graph was redeployed successfully afterward.
- All 19 final Worker versions independently verified at 100% traffic.
- Public/sign-in/document-health checks returned 200; unauthenticated protected routes returned 401.
- Live `CaregiverGuidelinesContent-DwmTgX7y.js` matched the tested build by SHA-256.
- Production Chrome and read-only D1 verification confirmed the existing current-snapshot recommendation was selected automatically, the selection review resolved with `guideline_selection_available`, and its analysis item completed. The page displayed the report and zero requests for user input. One unrelated service problem remained. No manual clinical selection was submitted by the agent.
- Local receipts: `.scratch/automatic-guideline-release-2026-10-11/`.

| Worker | Version at 100% |
| --- | --- |
| `polaris-ai` | `2080c40d-1c07-4f24-b245-db1762d92ff5` |
| `polaris-analytics` | `d5606af4-e2d7-418d-b127-049aff37781b` |
| `polaris-app` | `8704d82f-7656-4b28-81bc-a781f1424256` |
| `polaris-campaign-exports` | `6cdd129b-db59-49d6-b233-07448edc1e2d` |
| `polaris-case-refresh` | `244d3d77-e1cb-4d15-a00d-104fea30588c` |
| `polaris-cleanup` | `73d04eb8-36f9-42c0-9d26-a4b251a4c77a` |
| `polaris-cohort-matcher` | `8bfc9a8e-e957-4cc6-ae5b-778055ea8ab8` |
| `polaris-deep-search` | `4ea43fe2-64df-42fc-b54a-f472914ed8d7` |
| `polaris-doc` | `894e2a57-0cfa-4d16-803d-a3a31d256a83` |
| `polaris-gemini-proxy` | `f75d788a-dc2c-435a-b134-70bcdc46eaff` |
| `polaris-guideline` | `eacddc2e-99e4-4de2-9381-969998c780ce` |
| `polaris-molecular-tumor-board` | `19ac511a-fc6a-46c8-9f02-793768fb1876` |
| `polaris-notifications` | `94e091e8-0467-4c1a-b4c4-2e1f91b03ced` |
| `polaris-payments` | `7af212d8-7c06-456f-818b-69acee680120` |
| `polaris-payouts` | `f549a8b5-69e5-4807-92cd-48e6f050f2ca` |
| `polaris-pdf` | `f3d52a85-b53e-4789-a0b9-06dbcce59de8` |
| `polaris-pro-reports` | `091e0c9c-588d-4a51-825c-617b336d392e` |
| `polaris-second-opinion` | `1033179e-69f4-400d-b689-34b7bb5475f1` |
| `polaris-trial-matcher` | `d14aea57-f836-4391-82eb-bb6fa4ec29a4` |
