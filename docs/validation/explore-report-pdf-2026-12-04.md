# Explore task status and trial PDFs, December 4, 2026 (UTC)

Explore showed “Analyzing” for completed clinical results while Case Refresh waited for a required PDF. The dashboard now shows “Complete” for those results and reports the PDF status separately. Polling tracks each task and its PDF so an open dashboard picks up changes even when the overall refresh is still running. [Case Refresh](../architecture/case-refresh.md)

The trial PDF Worker failed on a fullwidth colon (`U+FF1A`) in English text. The renderer now loads the CJK font for East Asian punctuation even when the report contains no CJK letters. Guideline completion also records the exact report ID so a stored PDF can wake the waiting task. [Report PDFs](../operations/report-pdf.md)

## Release checks

The full suite passed 3,633 tests and skipped three. Lint, typechecking, the build budget, repository hygiene and the production dependency audit passed. [Commit](https://github.com/guopengwei/polaris/commit/630198f6de2bbfbce7767c305edc938f236040f1) · [Release checks](https://github.com/guopengwei/polaris/actions/runs/47289651557) · [Test job](https://github.com/guopengwei/polaris/actions/runs/47289651557/job/144894714820)

The PDF Worker answered its local health check under workerd at the configured compatibility date. Synthetic queued and direct trial exports rendered with the full, checksum-verified font. Both exported PDFs retained the fullwidth colon, fullwidth parentheses and ideographic full stop in extracted text.

The release host had no local `.dev.vars`. A read-only inventory confirmed the required secret names for all 19 Workers in both environments. [Release prerequisites](../operations/deployment.md#release-prerequisites)

## Deployment and case verification

The staging browser suite passed 48 checks and skipped 20. Production deployment finished at 07:57 UTC on December 4. A separate Cloudflare check matched all 19 active Worker versions in each environment to its release manifest, with each version serving 100% of its Worker's traffic. [Staging deployment](https://github.com/guopengwei/polaris/actions/runs/47289651557/job/144901519420) · [Staging browsers](https://github.com/guopengwei/polaris/actions/runs/47289651557/job/144903902526) · [Production deployment](https://github.com/guopengwei/polaris/actions/runs/47289651557/job/144904644737)

| Environment | App Worker version | PDF Worker version |
| --- | --- | --- |
| Staging | `7235ca21-9b41-4926-bd5c-19bb67393848` | `2a943b15-10db-4cb5-9cca-79a69af5d94b` |
| Production | `e96c45dc-85fd-4e3d-a887-5498fde21024` | `1bf29719-be94-4406-8644-0cf1470b697d` |

Both public revision endpoints returned the release commit. The production case dashboard required authentication. [Staging revision](https://polaris-app-staging.dpathsg.workers.dev/polaris-revision.json) · [Production revision](https://polaris.dpath.ai/polaris-revision.json)

For the reported refresh, all five original analysis jobs finished in their first generation. During rollout, the PDF queue produced the current trial report's file and Case Refresh validated it. An R2 metadata request confirmed the exact report's object was served as `application/pdf`. The signed-in Explore page showed all four analysis cards as “Complete”, and the Run all button was available again. The recovery used zero additional credits.
