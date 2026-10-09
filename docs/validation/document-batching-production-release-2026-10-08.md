# Document batching production release — 2026-10-08

Production deployed source commit `3ced690c3b91552fa5691417ac91aeaecf17d2b8`
from `main` on October 8, 2026 (America/Los_Angeles). Cloudflare verification
completed at `2026-10-09T03:37:21.388Z`. This record describes production;
the matching staging batch configuration was committed but not deployed.

## Released behavior

- The shared My records list shows localized, non-interactive “To be extracted”
  text for missing dates on pending or processing documents, on desktop and
  mobile. Existing dates remain visible. Missing dates can be set after
  processing ends when metadata editing is permitted.
- Production document queue deliveries contain up to five messages instead of
  one. The existing Worker processes five concurrently when delivered together,
  retaining individual acknowledgements and retries. The existing five-second
  batch timeout can deliver fewer messages when the queue has less work.

## Verification and deployment

`pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm test`, `pnpm build`,
repository hygiene, and the commit hooks passed. Full Vitest results were
431 passing files and 2 skipped files; 2,675 passing tests and 3 skipped tests.
The auth integration and live Gemini tests were skipped. Focused tests verified
five concurrent extractions, the existing lower concurrency limit, individual
message acknowledgements, date placeholders, and both environment configs.
Production and staging document Worker deployment dry runs passed.

`pnpm env:check` reported the absent local `.dev.vars`. The documented
missing-local-file exception was used: read-only production secret inventories
contained every name required by `WORKER_SECRETS` in
`scripts/env/push-secrets.mjs`. No local secret file was created. No secret
rotation, migration, or release-gate change was required.

After the deployment-order dry run, `pnpm run deploy:all:production --skip-build`
used the already verified production build. All 19 Workers succeeded, with no
failed targets. The main app deployed from `build/server/wrangler.json`.
Read-only Cloudflare deployment inventories confirmed every version below was
active at 100% and matched the deployment output.

The production `polaris-documents` consumer was read before and after deployment:
`batch_size` changed from 1 to 5. Verified settings also retained `max_retries=4`,
`max_wait_time_ms=5000`, `max_concurrency=10`, and `retry_delay=0`.

Authenticated browser verification was rejected because permission to access
`polaris.dpath.ai` was declined. No browser workaround or new production
patient upload was attempted. UI behavior is covered by component tests;
live verification establishes deployed versions and queue settings, not an
end-to-end provider extraction or authenticated UI session.

## Active immutable versions

| Worker | Version at 100% |
| --- | --- |
| `polaris-ai` | `8a9cae5f-fe6f-4198-9427-38ceaf77c901` |
| `polaris-analytics` | `1c56af83-a5d2-4ecb-91f8-852004c1d77d` |
| `polaris-app` | `44eb7340-58d8-420e-92c7-89dfc76557ec` |
| `polaris-campaign-exports` | `c62719d9-5d6a-43e9-a4a2-8132e8fc5759` |
| `polaris-case-refresh` | `a14e688c-d874-437f-937a-1430c350c17c` |
| `polaris-cleanup` | `8876f937-0697-417b-9147-f45fc7eb6015` |
| `polaris-cohort-matcher` | `1f9fb9f0-368e-408a-93da-286d7a5ce34a` |
| `polaris-deep-search` | `0122177d-b9df-4fb9-8cc7-39960d982ab7` |
| `polaris-doc` | `715b9f40-3393-4253-9cdd-d03d798aaad6` |
| `polaris-gemini-proxy` | `ad99cffd-4890-4e29-b63d-8164213b4283` |
| `polaris-guideline` | `1a407b36-e1c7-4937-9493-a75d320dcd0d` |
| `polaris-molecular-tumor-board` | `9f562545-c48c-4ff0-ba3a-c7820c60ea6c` |
| `polaris-notifications` | `c1a7f9b6-173a-4ca2-b525-fa3494242956` |
| `polaris-payments` | `542bd838-e9c6-4c5a-aa04-2a5d1aa4412b` |
| `polaris-payouts` | `078d9c25-7a35-4e3b-8ecc-9294556d89f8` |
| `polaris-pdf` | `c091f952-b6bb-4794-a906-151b68f02da5` |
| `polaris-pro-reports` | `311d16c4-1991-4ac7-8c99-51baa8309ef3` |
| `polaris-second-opinion` | `368c6842-cd30-4045-ae4e-2a7d1ca503b8` |
| `polaris-trial-matcher` | `0a45bf09-9b27-4633-a934-2646ab85787a` |

Read-only verification used the Cloudflare
[Worker deployment inventory](https://developers.cloudflare.com/api/resources/workers/subresources/scripts/subresources/deployments/methods/list/)
and [queue consumer inventory](https://developers.cloudflare.com/api/resources/queues/subresources/consumers/methods/list/).
