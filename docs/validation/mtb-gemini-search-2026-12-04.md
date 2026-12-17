# Gemini Google Search for Molecular Tumor Board

The December 4 release enables Gemini's `google_search` tool on the production app and Molecular Tumor Board worker. Direct requests use structured prompt 8. The prepared Case Refresh contract uses prompt 7 and preserves the Pathways and Tumor Biology section. Search-enabled requests have a distinct cache identity. [Implementation](https://github.com/guopengwei/polaris/commit/fb613b61aff904a422577b9713c103531d7fbbfa) · [Report contract](../molecular-tumor-board.md)

## Verification

The local suite passed 3,635 tests with three skipped. A worker integration test used simulated Gemini responses to verify the Interactions API request, citation validation and publication of the supporting passage and reference in the Pathways section. A separate test started a new structured report from the same documents after enabling Search. Staging already had a verified report with one recorded provider search, 13 sources and four cited claims. [Worker integration tests](../../tests/molecular-tumor-board.worker.test.ts) · [Hosted tests](https://github.com/guopengwei/polaris/actions/runs/47299988686/job/144928838196)

Lint, typechecking, the production build, route budgets, repository hygiene and the production dependency audit passed. The release host had no local `.dev.vars`. Read-only Wrangler inventory confirmed the expected secret names across all 19 workers in both environments, including the Gemini credential on both tumor-board workers. Both D1 targets were current before deployment. [Release checks](https://github.com/guopengwei/polaris/actions/runs/47299988686)

## Deployment

Production deployment completed at 01:06 Pacific on December 4. Independent Cloudflare checks matched all 19 active worker versions in each environment to the signed manifests at 100% traffic. Both deployed apps and both tumor-board workers had `GROUNDED_EVIDENCE_V1_MTB=true`. The staging and production revision endpoints returned `fb613b61`. [Staging deployment](https://github.com/guopengwei/polaris/actions/runs/47299988686/job/144933577466) · [Production deployment](https://github.com/guopengwei/polaris/actions/runs/47299988686/job/144937223011)

| Environment | App version | Molecular Tumor Board worker version |
| --- | --- | --- |
| Staging | `2baebe52-3ce8-4190-927f-4fdd293bdfff` | `944a1fb9-d01d-46ce-98a8-94574b279f5c` |
| Production | `181000b9-adc0-4989-901f-73bebc161650` | `b8e32033-90ec-4c60-8abb-d27abbd99e43` |

The staging browser activated the new release at revision 3 and restored the prior release at revision 4. D1 recorded `future_runs_only` for both events and zero release-triggered refreshes for the new release. The browser suite passed 48 checks with 20 skipped. [Browser qualification](https://github.com/guopengwei/polaris/actions/runs/47299988686/job/144936223793)

Production prepared `release-feb88d7ee43bfba02ae8b16cf5cd196f` with 19 verified workers and eight family contracts. At preparation the active clinical release was revision 8 with Molecular Tumor Board prompt 6. [Activation procedure](../operations/deployment.md#case-refresh-release-preparation-and-cutover)
