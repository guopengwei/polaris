# Structured MTB production release — October 16, 2026

Deployed to [polaris.dpath.ai](https://polaris.dpath.ai) after staging.
The structured viewer and generation flags are enabled in both environments.
Production external grounding remains disabled. The final production app
deployment was created at `2026-10-16T07:26:02.641594Z`.

## Source and rollout

- Implementation: `856f5ebbfa27c24d6521eac6448244877a91018a`.
- Production viewer phase: `636fd3f5f9185e682a286194e8a9d963ac21030f`.
- Production generation activation: `5770bd1f58d8ec246e1f92891bf3cc7b64d8fd62`.
- All 19 Workers deployed in repository dependency order in each environment.
  Production first enabled the viewer while generation remained off; the MTB
  consumer and then the app producer were deployed with generation enabled.
- Additive migration `0093_mtb_structured_result.sql` applied to staging and
  production before the new readers and writers. No pending migrations remain.
- No secrets were rotated, historical reports backfilled, or clinical release
  activation pointers changed. Both pointers were compared before and after.

## Verification

- Frozen-lockfile install and environment-specific builds passed. Commit hooks
  passed Biome, TypeScript and repository hygiene checks. Earlier lint, focused
  tests, full-suite results, browser accessibility and PDF evidence are recorded
  in [local validation](mtb-structured-result-local-2026-10-15.md).
- The release host has no `.dev.vars`; the documented remote-inventory exception
  was used. All required production secret names were present across all 19
  Workers. Staging retains its intentionally disabled OpenAI/payment/analytics
  credentials; Gemini is present on the affected app and MTB worker.
- All 38 final active Worker versions match deployment output at 100% traffic.
  Remote variables match checked-in target configuration with no drift.
  Immutable app/MTB versions independently confirm the rollout flags.
- Each environment passed 18 HTTP/asset checks: public/auth routes, browser
  sign-in redirects for protected MTB persona routes, unauthenticated API
  rejection, MTB/PDF/Case Refresh health, and a deployed client-asset hash.
- Both databases have the two new report columns, zero foreign-key violations
  and no overdue queued LLM dispatches at the recorded checks.
- Staging and production MTB workers each completed a scheduled invocation
  with outcome `ok` and zero exceptions. Bounded tails retain event type, outcome
  and exception counts only; no request bodies, patient content or model output
  were recorded.

Authenticated provider generation and patient/caregiver/support sessions remain
unverified because this host has no staging QA credentials. No live generation,
email, payment or historical repair was initiated. Synthetic component and
mocked provider tests establish implementation coverage, not clinical validation.
The rollback switches and prompt-6/7/8 compatibility are retained; the global
current-version target remains 7 pending that authenticated follow-up.

## Database recovery bookmarks

- Staging: `00001e6a-00000002-00005106-87aee6260273fb58a497212ac857ea3e`.
- Production: `0000ea79-0000d4ff-00005106-7b219f307b80df498509b308a451c2d3`.

The migration is additive. A rollback should disable the matching feature flags
and keep the new nullable columns; a database restore is not the normal rollback.

## Final immutable versions

| Configuration | Staging | Production |
| --- | --- | --- |
| `wrangler.guideline.jsonc` | `0925c903-a597-4c6f-8d9b-5834c7d029bb` | `0d9d325a-149d-4869-8872-4655fa100e6b` |
| `wrangler.deep-search.jsonc` | `560b3fcc-b26d-479f-bf0e-3e26181c38d0` | `d9d5ce1e-0e0c-40e0-9981-162d145c94bb` |
| `wrangler.ai.jsonc` | `86ab80fd-86b2-44d6-a2ff-79dc006c0828` | `20dd8631-7a68-41b7-87e1-1d7edf382281` |
| `wrangler.doc.jsonc` | `4a9c9cca-a030-4c00-83fb-56f7e257c505` | `0ab5a7de-4c77-472b-810b-8ef56c966c58` |
| `wrangler.second-opinion.jsonc` | `4a32cba7-4e1a-467f-a5b6-a470f3e73097` | `898b540e-68fd-4335-85f7-83811f47841d` |
| `wrangler.trials.jsonc` | `4d64fdf4-fa6f-47a3-ae6f-2da12cc0a489` | `9d884311-cf2f-4888-8863-83fa3de5081d` |
| `wrangler.molecular-tumor-board.jsonc` | `e3ad5071-20cf-4ea6-aaae-08be5bcd19ac` | `716f231d-65a7-46c1-9d4a-c1d223797d5f` |
| `wrangler.pro-reports.jsonc` | `d886fd5c-61b5-4b5b-8518-2e762769c75a` | `78710f3c-150a-4551-9873-6df4f69e1af6` |
| `wrangler.pdf.jsonc` | `25ac91fb-3b93-4a99-9da6-78eabdb9d449` | `f37fea29-3a27-4dd5-9f13-b0d3a5ee2c6f` |
| `wrangler.case-refresh.jsonc` | `9f3fc259-6c50-4c63-a881-c764d3140ad3` | `5a2479a1-e8bc-4083-a9f5-0de865702900` |
| `wrangler.jsonc` | `dfe234ff-9176-4697-9346-1fede1914d4c` | `d5e19aea-2555-4125-befd-59771a179da2` |
| `wrangler.payments.jsonc` | `9b2f9198-ea4c-4853-93f2-ced085307fb8` | `947982d1-bef0-4bee-a807-642833b984e3` |
| `wrangler.notifications.jsonc` | `f50e7095-7c66-48d0-97e9-4ecbeb62c925` | `b1438a93-0b54-462b-8e1b-fba3db107f2b` |
| `wrangler.gemini-proxy.jsonc` | `8b585ab8-38e6-4a35-a8d3-9a6cc0f4867e` | `9fa2b8ad-db98-4e71-a6ec-487baee96083` |
| `wrangler.payouts.jsonc` | `17927c8a-7d44-4a62-9dbe-c22cc11c0ad3` | `8ee35ff5-a513-4069-83db-df8e00114827` |
| `wrangler.cohorts.jsonc` | `208f8d6f-8a61-412e-8494-55a9cad26cc3` | `5501f525-b66b-442d-a162-b1cd38c118ba` |
| `wrangler.exports.jsonc` | `c0f95796-0a9c-4625-a51f-91f10eb82898` | `18a3ba17-de1c-45fa-93dc-70318dfcd46d` |
| `wrangler.cleanup.jsonc` | `a34da422-173e-46e1-b2dd-b225a1126180` | `83c9e8c3-ab30-46b9-9fca-0defda9f8c00` |
| `wrangler.analytics.jsonc` | `496f5d21-010f-48a7-807e-067de99800f7` | `7195563a-7fb6-48e4-9c02-4fc68ae45c9e` |

[Deployment evidence](../../.scratch/mtb-redesign-validation/deployment/) includes
version/secret-name inventories, migrations, smoke results, database checks,
content-free tail summaries and deployment logs.
