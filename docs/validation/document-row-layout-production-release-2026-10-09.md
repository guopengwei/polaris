# Document row layout — production release

Code commit: `2809d985`, pushed to `origin/main`.

## Cause and change

Desktop document review rows exceeded the virtual list's fixed 80-pixel slots.
Chrome measured four 105-pixel review rows overflowing into neighboring records.
The list now observes each rendered row's height and recalculates subsequent
positions when content or available width changes. Fixed-height users of the
shared scroll component retain their existing behavior. The document table
also widens the status column and adds spacing between badges and review links.

A regression test reproduced the incorrect 80-pixel next-row position before
this fix; it now verifies growth to 145 pixels and shrinkage to 69 pixels.
A Chrome fixture using the real table and application styles verified zero
overlap in normal and large-text RTL layouts. The temporary fixture source was
removed; the synthetic desktop screenshot remains in
`.scratch/document-row-layout/fixed-desktop.png`.

## Four-document investigation

The newly uploaded records used the previously deployed date validation code.
All four review reasons were `missing_clinical_dates`, with no omitted timeline
events. Stored diagnostics and bounded read-only source inspection showed:

| Source | Omitted lab dates | Correction attempts | Accepted corrections |
| --- | --- | --- | --- |
| Molecular result page A | 12 | 0 | 0 |
| Molecular result page B | 15 | 0 | 0 |
| Laboratory continuation, printed page 2 | 5 | 1 | 0 |
| Laboratory continuation, printed page 4 | 2 | 1 | 0 |

The molecular pages' extracted text contains only a received date. Laboratory
page 2 begins with five blood-count results before a dated chemistry panel;
page 4 begins with urine results before a separately dated coagulation panel.
Inspection of both original images confirmed the continuation results have no
panel date on these uploaded pages. A date on a different panel does not
establish their date. Historical correction response bodies are not retained,
so the zero accepted-correction count does not distinguish a failed provider
request from an empty or rejected proposal.

The appropriate source is the complete report, with the page containing each
panel's heading and date included in one multi-page upload. No date inference
was weakened, patient records changed, or provider reprocessing performed in
this investigation. Temporary source text and original images were removed.

## Release verification

- Frozen-lockfile install, lint, typechecking, production build and packaging passed.
- Full suite: **437 files passed, 2 skipped; 2,872 tests passed, 3 skipped**.
- No local `.dev.vars` was present. Per the documented deployment exception,
  read-only inventories verified all required secret names across 17 targets;
  no secret values were copied locally.
- The full 19-Worker deployment completed with zero failures. Production used
  top-level Wrangler configuration, with no migrations or configuration changes.
- Deployment timestamps: 2026-10-10T04:27:01.709857Z through 2026-10-10T04:30:26.940427Z.
- Independent Cloudflare inventory confirmed every expected version at 100%.
- Public/sign-in and document health endpoints returned 200; unauthenticated
  dashboard and managed-document requests returned 401.
- The live `query-client-provider-DXxjbTFN.js` asset matched the verified build
  byte-for-byte (SHA-256). Unrelated root-shell edits were excluded, retaining
  `root-CpuRSxbH.js`.
- Reloading the affected patient in Chrome verified all 11 rows with zero
  overlaps: review rows measured 93 pixels, ready rows 69 pixels, status column
  160 pixels. Production screenshot: `.scratch/document-row-layout/production-fixed.png`.

| Worker | Version at 100% |
| --- | --- |
| `polaris-ai` | `6cfb9412-07e4-4a00-9049-113dc360f3c8` |
| `polaris-analytics` | `d27d2175-83f8-4ef2-9a99-0ccf654a2d17` |
| `polaris-app` | `7fb2692b-868f-4f1c-b61e-769da36ee7ac` |
| `polaris-campaign-exports` | `991d5e7f-cb97-4a77-aca5-fad3462f56b4` |
| `polaris-case-refresh` | `c35fb350-3412-454f-a082-72f2f01da67d` |
| `polaris-cleanup` | `d43f8395-9d96-49e7-ac8c-0eaa7c3dcc9c` |
| `polaris-cohort-matcher` | `d8efc8d6-beaf-4934-96eb-6cdaea53efd6` |
| `polaris-deep-search` | `cbbdd613-0faf-48fe-bcad-8c0f4ac2c0f0` |
| `polaris-doc` | `f2fb6960-5778-46df-9c71-706bd54e9c82` |
| `polaris-gemini-proxy` | `89590c63-082f-426f-acc9-afee76a1548b` |
| `polaris-guideline` | `85c84607-266b-4b16-9206-f7944e229116` |
| `polaris-molecular-tumor-board` | `0a33f499-73ac-45c9-ae9e-c8c57b94e30a` |
| `polaris-notifications` | `63dbdbd4-0770-43a6-9c5f-c5253502881a` |
| `polaris-payments` | `0d04fe45-9335-47e6-bdb7-a4d9ee36d832` |
| `polaris-payouts` | `5709894e-1edf-48e2-8572-b226a4228201` |
| `polaris-pdf` | `61b3702e-120d-46fd-8095-12258d055226` |
| `polaris-pro-reports` | `eb0b4a7f-8c03-4570-b839-1a51188044b0` |
| `polaris-second-opinion` | `340fe64f-f9d9-466a-b9f9-8db97b49cb7b` |
| `polaris-trial-matcher` | `cb49960b-2365-41aa-a2fa-717cf6f4407f` |

Release logs and JSON receipts are retained in
`.scratch/document-row-release-2026-10-09/`.

