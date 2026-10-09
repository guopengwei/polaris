# International clinical dates — production release

Release date: 2026-10-09 (America/Los_Angeles). Deployments completed between
00:07 and 00:16 PDT (07:07–07:16 UTC).

## Scope and source

Code commit: `4dba0e85ed03487d28c16965b794d62d541ca02f`, pushed to `origin/main`.
The reported compact Chinese report date was present in OCR but absent from
source-supported date evidence. This release unifies international date parsing
and source scanning, adds Unicode decimal digits and localized Gregorian month
forms, converts explicitly supported calendars, and rejects ambiguous ordering
and unsupported conventions. See [Clinical date handling](../reference/clinical-date-handling.md).

The release was built from a clean managed checkout of that exact commit.
Uncommitted root-shell/UI work in the primary checkout was excluded. The root
client asset matched the then-current production asset before deployment.
No migrations, secret rotations, Wrangler configuration edits or release-gate
changes were required.

## Pre-deployment verification

- `pnpm install --frozen-lockfile` passed with pnpm 10.17.1 and the canonical lockfile.
- `pnpm lint` passed, including locale coverage, D1 write-model, module-size and
  TypeScript checks. Biome retained 66 existing warnings and two informational diagnostics.
- Full `pnpm test --silent`: 433 files passed, two skipped; 2,806 tests passed,
  three skipped. This includes the international extraction regression suite
  and all twelve months in long/short form for every Polaris language.
- `pnpm build` passed; the main app was packaged from `build/server/wrangler.json`.
- Deployment-order dry run listed all 19 targets in repository order. Wrangler
  dry-run packaging passed for the document Worker and built main app.
- A synthetic local Workers runtime probe passed 394 parser/scanner checks.
  Installed Wrangler 4.125.0's workerd binary supports compatibility dates only
  through 2026-08-27, so that isolated probe used this older date. Production
  configuration remained 2026-09-03; the probe is supplemental evidence, not an
  exact production-runtime or provider-backed extraction test.

`pnpm env:check` reported the absent local `.dev.vars`. The deployment guide's
missing-local-file exception was used: read-only production secret inventories
contained every name required by `WORKER_SECRETS` in
`scripts/env/push-secrets.mjs`. No production secret values were copied locally.

## Deployment and live verification

The authorized production release used
`pnpm run deploy:all:production --skip-build` with the verified build.
All 19 targets succeeded. Second-opinion and payments uploads each hit one
transient `fetch failed` error and succeeded on the deployment script's second
attempt. There were no terminal deployment failures.

A read-only Cloudflare deployment inventory verified every active version
below at 100%, matching the version IDs reported by this release. The document
Worker's `/health` returned HTTP 200, `status: ok`, a successful D1 query with
no queued jobs at check time, and an attached AI queue.

HTTP checks after the main app deployed:

| Path | Expected and observed status |
| --- | --- |
| `/` | 200 |
| `/auth/sign-in` | 200 |
| `/dashboard` without a session | 401 |
| `/api/documents/release-date-check/markdown` without a session | 401 |

These checks establish deployed code, service health and unauthenticated access
behavior. No new production patient upload, model extraction or automatic
resolution of existing manual-review records was performed. Previously stored
review state is not changed merely by deploying the parser.

## Active immutable versions

| Worker | Version at 100% |
| --- | --- |
| `polaris-ai` | `f3baef4f-bebc-490e-a720-430456018779` |
| `polaris-analytics` | `c7964562-1dc9-4e35-998f-825a4ea7fb7b` |
| `polaris-app` | `7218b657-3050-4004-91d6-a743e8cabc36` |
| `polaris-campaign-exports` | `b562a8a1-20ba-42e6-92b5-5a68b6092201` |
| `polaris-case-refresh` | `ea952606-d25f-4d4b-9120-3fd756d21853` |
| `polaris-cleanup` | `2de4f25c-e312-466a-8834-97b0150604e3` |
| `polaris-cohort-matcher` | `865f50ae-d573-477b-8fea-81bb0664fa63` |
| `polaris-deep-search` | `30373e6b-3e67-488e-b7d9-b953f366b97f` |
| `polaris-doc` | `bd451020-8129-4364-a984-f41d781c413d` |
| `polaris-gemini-proxy` | `d124f53c-6ebd-4d55-8a10-f99fa891137a` |
| `polaris-guideline` | `82b20153-59fe-41ac-9e75-0650d4cf6881` |
| `polaris-molecular-tumor-board` | `5d20e982-ff8c-44cb-b11a-fd16015cf4ec` |
| `polaris-notifications` | `66b210a4-4189-4bfe-bb73-4b6c97f843ab` |
| `polaris-payments` | `2264828b-fd98-4bbb-b08e-61361f525278` |
| `polaris-payouts` | `f43418a7-4eae-461f-a4cc-ed15d377cf09` |
| `polaris-pdf` | `992d431e-6569-4cd5-bfe4-0c34a5c44399` |
| `polaris-pro-reports` | `53aed1c4-3175-468a-9fef-b38a52e2a576` |
| `polaris-second-opinion` | `0ab733b3-2d43-4145-8802-d572004c7886` |
| `polaris-trial-matcher` | `56a6b071-7209-4430-b2ed-95f55b1fadba` |

Local verification logs and JSON receipts are retained in
`.scratch/international-date-release-2026-10-09/` in the primary checkout.
Read-only verification used the Cloudflare
[deployment inventory](https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/deployments/methods/list/)
and [Worker script content](https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/content/methods/get/)
APIs.
