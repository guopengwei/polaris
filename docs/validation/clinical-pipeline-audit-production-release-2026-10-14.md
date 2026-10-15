# Clinical pipeline audit production release — October 14, 2026

Production deployment completed **2026-10-15T06:14:49.043Z** at [polaris.dpath.ai](https://polaris.dpath.ai).
Source: `866e1b80d49eb5006d8d36b62fa362cf5c72f5b4`, including the audit remediation in `b2261b4cbbf2c05783c49e2a0faf08f1d284198a`.
The [resolution ledger](../../.scratch/clinical-pipeline-audit-2026-10-14/RESOLUTION.md) maps all 35 findings to implementation and regressions.

## Scope and preparation

The release covers source revision ownership, retained document history, canonical snapshots, grounded LLM output, durable planning, immutable report generations, and multilingual PDF presentation. Release preflight also fixed interrupted payment-batch membership selection; its deterministic regression failed before the fix.

- Frozen-lockfile install, lint/typecheck, module-size/D1 write-model gates, production and staging builds, route asset budgets, and all 19 packaging checks passed.
- Full preflight suite: **481 files and 3,201 tests passed**; two files/three live tests skipped. The run used four workers and 30-second test/hook timeouts.
- Staging exposed a module-startup failure that packaging did not detect. The font loader imported a Node-only PDFKit dependency through `@react-pdf/font`. The final fix reuses the renderer's existing font engine. After this fix, **37 PDF tests**, typecheck, actual workerd startup, and six mixed-script runtime PDFs passed. The full application was rebuilt.
- Six pinned full Noto font assets were uploaded to both environment buckets and independently read back with matching SHA-256 hashes. Test subsets were not uploaded.
- The release host has no `.dev.vars`. The documented remote-secret inventory exception was used: all required production names were present. Before/after inventories preserve secret names, bindings and configured variables. No secrets were rotated.

## Cutover and schema

Both environments applied migrations **0090–0092**. The old input uniqueness indexes are absent, nonunique cache lookup indexes and planning/dirty-head columns are present, and foreign-key checks return zero violations.

Pre-cutover D1 Time Travel bookmarks:

- Staging: `00001e4c-00000000-00005105-3e11e24018f2bb59c6b0c95764a6f370`.
- Production: `0000ea6b-00001808-00005105-38cb126aed0a19750d043d89e85bf134`.

Guideline and second-opinion delivery was paused while temporary maintenance entrypoints rejected non-health HTTP calls and disabled scheduled writes. Durable canonical and legacy work counts were zero before migration. Production completed its pause/deploy/resume sequence in **277.9 seconds**, below the ten-minute accepted-job expiry window. Queue delivery is enabled again.

The first staging attempt stopped at PDF startup validation after eight targets deployed. Queue delivery was restored while the runtime fix was prepared; the subsequent full 19-target deployment succeeded. The initial failed attempt and final results are retained separately.

Zero durable rows do not establish that every legacy untracked HTTP invocation finished. Any old direct upsert reaching D1 after 0092 fails against its removed conflict target without mutating report content; this boundary was checked with a synthetic SQLite probe. Preserve this limitation when interpreting the cutover evidence. Do not roll back to old writers or restore input uniqueness after multiple generations exist; use a compatible forward release.

## Live verification

- **19 active versions per environment** match final deployment output at 100% traffic.
- **20 HTTP/asset checks per environment** passed: public/auth pages, protected routes, API rejection, Worker health, and a content hash of a deployed UI asset.
- Both guideline/second-opinion queues have delivery enabled; their consumers remain configured.
- Scheduled document observations completed without exceptions in both environments; staging also captured a successful Case Refresh invocation. Three production Case Refresh tail windows captured no scheduled events, so those windows do not establish invocation success.
- [Aggregate reconciliation evidence](../../.scratch/clinical-pipeline-audit-2026-10-14/deployment/production-dirty-head-reconciliation-evidence.md) independently confirms all 72 production dirty snapshot heads cleared in two bounded passes of 50 and 22 at 06:16–06:17 UTC. Staging also has zero dirty heads. No stale dispatches or foreign-key violations were found. Normal guideline work resumed after the refreshed snapshots were published.
- Operational queries and terminal reconciliation were read-only. The production clinical release activation pointer was preserved; this deployment did not activate a new clinical release set.

No live provider generation, authenticated patient journey, email delivery, payment submission, or historical clinical repair was initiated for validation. Font checksum and local actual-runtime rendering checks establish asset/runtime compatibility; they do not constitute clinical validation of stored reports. Historical review remains a separate operational task under the [rollout procedure](../operations/clinical-pipeline-audit-rollout.md).

## Immutable versions

| Configuration | Staging | Production |
| --- | --- | --- |
| `wrangler.guideline.jsonc` | `a25cbcea-4b0d-4c68-b886-5e91413bbdd0` | `6bce6435-4e19-45a1-a306-f637aa736a27` |
| `wrangler.deep-search.jsonc` | `68504950-0286-4c1b-bbc2-7fa5d8b982cc` | `930073a9-a73a-4ea0-8b98-d6caf93b61d8` |
| `wrangler.ai.jsonc` | `548762e2-da0e-4880-bdb6-804399fad315` | `8d879a25-a343-43fa-be60-847bc9a87358` |
| `wrangler.doc.jsonc` | `04eef0e8-1d74-449e-b76f-4ea8d188d1db` | `c8be04ef-ce2b-4588-a0a5-07fb4abca035` |
| `wrangler.second-opinion.jsonc` | `9c5c9abd-884e-41c2-bfd2-7b91dd683526` | `d5a89f5b-0e50-4371-ad25-532484b8f5fe` |
| `wrangler.trials.jsonc` | `ec5df26a-f445-4c5e-9ce5-98a4b5f16a9d` | `2cd6b1fc-bccf-4149-b2e2-3672134906ba` |
| `wrangler.molecular-tumor-board.jsonc` | `ae738511-60a3-41f0-b499-4ab631811b68` | `6b74695a-c288-46c2-8d74-2640a5b5df52` |
| `wrangler.pro-reports.jsonc` | `aa233bab-71d6-4bf4-849a-d1b8693bfa20` | `30875763-5e2a-463d-82b9-cd4bf9dff50f` |
| `wrangler.pdf.jsonc` | `a4646d78-ce26-4cb1-b7ad-ee839365a1b5` | `564ba75c-9bfb-4b32-9a7f-7d75560cf9fd` |
| `wrangler.case-refresh.jsonc` | `4329955e-6490-40c7-8347-2e92dfe2588e` | `c0a14b3b-ac20-4d8b-b67d-8effe4c2b08f` |
| `wrangler.jsonc` | `fc9d5a05-d622-4fd1-946e-8acf102545e4` | `92624bbc-a2f6-4e2a-b8c9-57bdddaefb80` |
| `wrangler.payments.jsonc` | `d1d43dc9-ff6e-4a1a-8ba1-6e529bba20ca` | `3684b854-5bf7-43fd-9059-28cbc8c7de90` |
| `wrangler.notifications.jsonc` | `b66e531d-2694-4c9e-983b-d7bedc30822c` | `01555474-938e-4d8d-a5c2-d7faba662997` |
| `wrangler.gemini-proxy.jsonc` | `2bbd50c0-7c7d-41da-bc97-26b6a2a735cb` | `39676065-d237-4c9e-89cf-d4de837dc7a4` |
| `wrangler.payouts.jsonc` | `165a8a53-646b-4571-9886-c1e5dbe21c5f` | `2cbf65e3-70fe-451c-94e5-1e8b2d85a674` |
| `wrangler.cohorts.jsonc` | `47bdc793-f7e5-4444-a2e6-d1cbc9f2eb05` | `a4df0f46-1b0e-4d88-bfef-9fd20d070c32` |
| `wrangler.exports.jsonc` | `349cacfe-1416-4eb7-867f-7ef06d153bcd` | `5609fc20-300f-47d2-86a6-c9120a2298c9` |
| `wrangler.cleanup.jsonc` | `702394bd-9e82-46f5-9cb2-e01bf302a5cc` | `dd777d14-0112-49ac-a1b4-e8ad07a5f910` |
| `wrangler.analytics.jsonc` | `be87a5f1-2922-4093-990e-99f0c1cb430b` | `d5e5cd10-2c6e-4ea3-8a0b-99de34062dce` |

## Evidence

The [deployment directory](../../.scratch/clinical-pipeline-audit-2026-10-14/deployment/) contains tests, startup/rendering evidence, font read-back hashes, bookmarks, migrations, deployment logs, version inventories, binding comparisons, HTTP results and content-free database/tail checks. Terminal output logs have trailing whitespace normalized; clinical content and secret values were not collected.
