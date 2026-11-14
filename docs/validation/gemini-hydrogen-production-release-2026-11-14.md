# Gemini 4 Hydrogen production release — November 14, 2026

Deployed to [polaris.dpath.ai](https://polaris.dpath.ai) using the production-only
release workflow. All 19 Workers serve the recorded versions at 100% traffic.
The Hydrogen clinical release is active at activation revision 7.

## Release identity

- Model migration: `d8be35516e95c20ffec72c10e03e06e33b2f7bc6`.
- Deployed commit: `0aade3c8a882a90820dc935284eb0a8000cdb5d4`.
- Active release: `release-b1279dce41c9cc81b5feed5ce1f758e8`.
- Manifest digest: `sha256:c57595d1a8b5ec9e800914f9116e07e0b1279dce41c9cc81b5feed5ce1f758e8`.
- [Production workflow](https://github.com/guopengwei/polaris/actions/runs/43545188774).
- Migration: `0094_update_gemini_models_to_gemini_4_hydrogen`.
- Staging was skipped for the requested production rollout.
- No secret rotation or feature-flag changes. Gemini Live retains its separate
  model because Hydrogen does not support the Live API.

## Verification and workflow exceptions

Frozen-lockfile installation, lint, typechecking, build, and the full CI suite
passed: 488 test files, 3,235 tests; two files and three tests were skipped.
The first release attempt stopped before any production mutation because a
trial-assessment timing test advanced fake time while real WebCrypto work was
pending. Commit `0aade3c8` makes each simulated provider round wait for all
available slots and includes delayed hashing in the regression test.

The release host has no `.dev.vars`; the documented remote-inventory exception
was used. All required secret names were present across 19 production Workers.
All deployed versions match the prepared release; deployed variables match the
checked-in production configuration.

Migration 0094 changed the model default to `gemini-4-hydrogen`. All 13 existing
Deep Search reports retain their original model values. Report, round and
citation counts were unchanged, and the foreign-key check found zero violations.
The pre-migration Time Travel bookmark is `0000eb48-00001f5a-00005123-d4eee09012732188a94543fb2136aa25`.

HTTP checks cover public pages, sign-in, protected dashboard/admin redirects,
and unauthenticated API rejection using browser and bot user agents. MTB, PDF,
and Case Refresh health endpoints return HTTP 200. These checks do not establish
provider-generation quality; no live clinical generation was used as a smoke test.

The workflow's final artifact-upload step failed because the GitHub Actions
artifact storage quota was exhausted. Migration, all deployments, signing, and
prepared-release recording succeeded before that failure. The manifest was
reconstructed from the deployed commit and D1 Worker-member records; its digest
exactly matches the signed production record, whose signature was retained.
No redeployment was needed for the artifact-upload failure.

## Clinical release activation

The fresh-session Admin Operations action activated the verified release at
`2026-11-14T02:48:18+00:00`, advancing revision 6 to 7. D1 read-back confirms all
eight active family contracts use `gemini-4-hydrogen` and the activation audit
event records the operator reason. The previous release
`release-0fa53ff61ae035c9c3e9df533664cdf3` remains the rollback target.

The history cohort had already completed `verify` with two consecutive
zero-delta scans. Before and immediately after activation, canonical terminal
state divergence and missing-current-provenance counts were both zero; no
unexpired admission capacity was in use. No overdue LLM dispatches were present
in the post-deployment check. Historical failed jobs and clinical review work
remain separate operational backlogs; this rollout does not resolve them.

## Immutable Worker versions

| Configuration | Production version |
| --- | --- |
| `wrangler.ai.jsonc` | `539e6b3a-9603-4ff9-981e-af0740dfc976` |
| `wrangler.analytics.jsonc` | `3dd36416-39d1-4e47-89f1-fd86fe3f60a0` |
| `wrangler.case-refresh.jsonc` | `5e279e75-1c69-4cdc-81fa-981d614b8f35` |
| `wrangler.cleanup.jsonc` | `8071becc-792d-4e24-b7d1-98654b0c6509` |
| `wrangler.cohorts.jsonc` | `522656b9-33af-472c-8b49-6b069bf39307` |
| `wrangler.deep-search.jsonc` | `1a3d99ea-d412-490f-9a2d-18d21504ad63` |
| `wrangler.doc.jsonc` | `c85b7755-e634-4c92-8ed0-4d076b4e65bb` |
| `wrangler.exports.jsonc` | `e0ecad5e-7c60-41fa-b357-8f42cd84c945` |
| `wrangler.gemini-proxy.jsonc` | `0f70692f-9aad-49eb-b90e-9e784b14319c` |
| `wrangler.guideline.jsonc` | `b073c157-17a9-460f-a872-73e668b7aec0` |
| `wrangler.jsonc` | `5ea447da-f326-4ada-b920-0adbbf181b18` |
| `wrangler.molecular-tumor-board.jsonc` | `2dc3f8ba-7d12-417f-8281-aa29429feebf` |
| `wrangler.notifications.jsonc` | `22db5359-3975-4ffe-be7f-b405022c21ef` |
| `wrangler.payments.jsonc` | `5dd2f4f8-20d0-402d-9316-abc839b0d12d` |
| `wrangler.payouts.jsonc` | `b78c7705-fbc0-443c-bb8d-36cc91f43721` |
| `wrangler.pdf.jsonc` | `b5d8928f-cfea-4cda-8cbe-88a24b85eba6` |
| `wrangler.pro-reports.jsonc` | `cb65b22a-e108-46e5-a407-de3f3713d4f5` |
| `wrangler.second-opinion.jsonc` | `d3d497cf-554d-4b6e-a6fe-e63edf8c93fe` |
| `wrangler.trials.jsonc` | `861d168c-061f-4093-a8c7-d3ead0b1be74` |

Local evidence is retained under `.scratch/hydrogen-production/`, including the
reconstructed signed manifest, workflow logs, secret-name and version inventories,
database checks, and HTTP checks.
