# Code review remediation — production, October 12, 2026

## Authorization and scope

The operator explicitly approved research export schema `structured_allowlist_v2`
and instructed: "export schema approved. apply migration and deploy".
Production deployment completed on October 12 Pacific time (October 13 UTC).

- Source commit: `79fcd15cd0f82961dc99f0d8f8980bc591f1d8fa`.
- Cloudflare account: `e088ff4cfbabbcf4f331f420b459d417`.
- Production D1: `polaris-prod-db`, `cda78400-d9a2-4fa8-8631-7b881c4dce81`.
- Application: <https://polaris.dpath.ai>.
- All 19 Workers deployed at 100%; remote deployment inventory matched every
  returned immutable version ID.
- Research export approval is enabled in both deployed app/export versions.
  The approved schema excludes narratives and restricts structured text to
  fixed vocabulary. The approval is specific to this schema.
- No secrets were added or rotated. No staging deployment was performed.
- The Case Refresh activation pointer remains at revision 6,
  `release-0fa53ff61ae035c9c3e9df533664cdf3`. This operational code deployment did
  not activate another clinical release or trigger a release-change cohort.

Implementation details and finding coverage are in the
[remediation record](code-review-remediation-2026-10-12.md).

## Database rollout

Saved the current Worker inventory and D1 Time Travel bookmark before migration:
`0000ea50-0000a31a-00005103-a258a94f412f332f0c83d23d33ddac3e`.

Applied migrations `0078` through `0085` with `pnpm db:apply-prod`, before any
new Worker deployment. All eight succeeded; the subsequent remote migration
list reported no pending migrations. Migration preflight identified 72 snapshot
heads and zero eligible legacy invitation-only principals. Verification found
all 72 heads, zero missing heads, and zero foreign-key violations.

## Release checks

- Frozen lockfile installation and generated types passed.
- Full Vitest run: 456 files passed, two skipped; 3,040 tests passed, three
  existing skips.
- Lint, locale checks, D1 write-model checks, module budgets, TypeScript,
  repository hygiene, and commit hooks passed.
- Production build, graph deployment plan, all 19 Wrangler packaging dry runs,
  and route budgets passed. Shared CSS remained 31.6 KiB gzip.
- Production dependency audit: no known vulnerabilities.
- `.dev.vars` is absent on this release host. The documented exception was
  used: read-only remote inventory verified every required secret name across
  all Workers. No secret values were copied into this checkout or logs.
- The host's pnpm wrapper tried an automatic reinstall during the first commit
  attempt. That attempt was stopped; the same hooks passed with
  `pnpm_config_verify_deps_before_run=false` using the verified installation.

Deployed the verified build with:

```bash
pnpm_config_verify_deps_before_run=false corepack pnpm \
  deploy:all:production --skip-build
```

The build was completed immediately before deployment; `--skip-build` reused
that verified artifact. The graph completed without deployment failures.

## Live verification

- All 20 HTTP checks passed: public home and sign-in returned 200 with one main
  landmark and one page heading for browser and bot requests; dashboard,
  messages, Assistant, and password routes redirected unauthenticated HTML
  requests to sign-in; the unauthenticated messaging API returned 401.
- Document, Case Refresh, payments, payouts, cohorts, and export Worker health
  endpoints returned 200.
- The initial smoke script omitted `Accept: text/html` and received the expected
  JSON-client 401 behavior on protected pages. The corrected browser-request
  check verified redirects; no application change was needed.
- Read-only terminal reconciliation before and after deployment returned zero
  candidates, zero findings, and zero writes.
- After deployment: zero stale LLM dispatches, zero stale export dispatches,
  zero missing snapshot heads, and zero foreign-key violations.
- Deployed trigger output confirmed document/Case Refresh/export one-minute
  schedules, payout half-hour schedule, cohort daily schedule, and queue
  bindings. Document and export scheduled invocations were observed succeeding
  without exceptions on their new immutable versions. Case Refresh health
  passed; a scheduled completion was not observed in the bounded tail window.

Authenticated browser journeys, paid provider requests, export delivery to a
researcher, distributed failure injection, and the daily cohort/half-hour payout
cron were not exercised by these read-only smoke checks. Local regression tests
cover their changed logic with synthetic data and mocked external services.

## Immutable Worker versions

| Configuration | Version |
| --- | --- |
| `wrangler.guideline.jsonc` | `1896ab1b-32bf-41bb-8748-a690b72be612` |
| `wrangler.deep-search.jsonc` | `09dd8dbe-0f5d-49ab-a1ff-6b78c5f80ac9` |
| `wrangler.ai.jsonc` | `e175669b-993e-4aaf-96d7-05087e0ea78d` |
| `wrangler.doc.jsonc` | `eadf68f3-cdfe-45c3-864c-ab9b411d1b73` |
| `wrangler.second-opinion.jsonc` | `d5914aef-47b3-4182-ae73-1be18dd1ee06` |
| `wrangler.trials.jsonc` | `2037891b-fd8b-475e-8601-1c4a94d6d0c6` |
| `wrangler.molecular-tumor-board.jsonc` | `c6810c7d-28bb-4c28-ad2d-873f7bfde571` |
| `wrangler.pro-reports.jsonc` | `ed0a8042-33f3-46e6-88c9-1a14625e267d` |
| `wrangler.pdf.jsonc` | `b1e425c3-74e9-455e-b094-8d6e0de06ffd` |
| `wrangler.case-refresh.jsonc` | `124831ba-b062-4409-a1c5-ff2640aa76e1` |
| `wrangler.jsonc` | `ea9321d9-e607-4026-8762-9caa959664ff` |
| `wrangler.payments.jsonc` | `41eb8ab4-5993-4d0e-8d03-f2c1a62e2af8` |
| `wrangler.notifications.jsonc` | `2aad0ba3-1832-46b2-98c9-584e630d002d` |
| `wrangler.gemini-proxy.jsonc` | `b01087b4-b1df-44b8-8b35-caef1f27105a` |
| `wrangler.payouts.jsonc` | `ddbf4ec5-f3cb-49a5-8391-26462804e33b` |
| `wrangler.cohorts.jsonc` | `4e5f9957-843f-46d6-9d03-42e807b026e6` |
| `wrangler.exports.jsonc` | `2513d1d8-6566-4678-9569-23c59931fae6` |
| `wrangler.cleanup.jsonc` | `b378ed60-ccf0-4c36-a331-247eab1f5906` |
| `wrangler.analytics.jsonc` | `b6de29a4-2bcc-4028-9d04-23a2ed7ee1a9` |

Review reports and safe operational evidence are versioned under
`.scratch/code-review-2026-10-12/`, including migration logs, the before/after
Worker inventories, version binding checks, HTTP results, terminal audits, and
content-free tail summaries. Staging browser credentials and branch protection
remain unchanged.

Wrangler commands were checked against the installed CLI and the official
[Cloudflare D1 command reference](https://developers.cloudflare.com/workers/wrangler/commands/d1/).
