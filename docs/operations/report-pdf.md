# Report PDF presentation and recovery

The PDF Worker and direct Trial Candidate Assessment export share the
[PDFKit renderer](../../workers/pdf/utils/pdfkit-renderer.ts). A PDF is a
presentation of an identified clinical artifact; regenerating it does not
rerun the analysis, translate its clinical content, or make it current.
See [Reports read models](../architecture/report-and-queue-read-models.md) for
the distinction between execution, historical artifacts, and currentness.

## Font assets

Provision all six full Noto assets in each environment's existing R2 bucket.
The pinned upstream commits and SHA-256 checksums are in
[the font manifest](../../config/pdf-fonts.json); the runtime object names are
defined by [the font loader](../../workers/pdf/utils/fonts.ts).

| Script coverage | R2 object key |
| --- | --- |
| Extended Latin, combining marks, Greek | `system/fonts/NotoSans-Regular.ttf` |
| Han, kana, Hangul, East Asian punctuation and fullwidth forms | `system/fonts/NotoSansCJKsc-Regular.otf` |
| Arabic | `system/fonts/NotoSansArabic-Regular.ttf` |
| Thai | `system/fonts/NotoSansThai-Regular.ttf` |
| Lao | `system/fonts/NotoSansLao-Regular.ttf` |
| Myanmar | `system/fonts/NotoSansMyanmar-Regular.ttf` |

These supplement built-in Helvetica. Script detection covers the whole
presentation, including notices, metadata, and footer. Mixed content loads
every required font, independently of the report's locale. Loads and font
stores are request-local; a failed request cannot poison a later attempt.
Missing, empty, invalid, or oversized font assets, uncovered characters, and
invalid shaped glyphs fail retryably instead of publishing unreadable text.
The Worker reads R2 rather than downloading fonts at render time. No new
secret or binding is required.

Download and verify locally:

```sh
node scripts/pdf/prepare-fonts.mjs
```

The verified downloads are cached in `.cache/pdf-fonts` by default. To provision
the default local app/PDF Worker bucket, run from the repository root:

```sh
node scripts/pdf/prepare-fonts.mjs --bucket polaris-prod-storage
```

This uses Wrangler's local R2 state even though the configured bucket name
contains `prod`. For local `--env staging`, use `polaris-staging-storage`
instead. Use the same local persistence directory when starting the app or
Worker; the script uses Wrangler's default persistence location.

For an authorized rollout, upload to the explicitly selected environment bucket:

```sh
node scripts/pdf/prepare-fonts.mjs --bucket polaris-staging-storage --remote
# Production rollout only, after staging validation:
node scripts/pdf/prepare-fonts.mjs --bucket polaris-prod-storage --remote
```

Without `--remote`, `--bucket` writes only to Wrangler's local R2 storage. The
script does not deploy code. Never upload `tests/fixtures/pdf-fonts`: these are
small test-only subsets and intentionally do not cover all clinical text. The
fonts use the SIL Open Font License; retain the upstream license with any font
redistribution. Check the target account and bucket using the normal deployment
procedure before remote writes.

Both environment buckets received the full pinned assets with independent
remote readback and checksum verification in the
[October 14 audit release](../validation/clinical-pipeline-audit-production-release-2026-10-14.md).
That dated record establishes the rollout evidence; repeat provisioning and
verification for a new environment or changed asset manifest.

## Worker runtime and presentation

[The font adapter](../../workers/pdf/utils/pdf-font-adapter.ts) obtains embedded
Fontkit fonts and built-in font metrics from the renderer's existing
`@react-pdf/pdfkit` engine. Do not introduce a runtime import of
`@react-pdf/font`: its Node PDFKit dependency previously evaluated a PDF/A file
URL at module startup and caused Cloudflare error `10021`, despite a successful
dry-run bundle. The fix serves both the standalone PDF Worker and direct app
exports; an app Vite workaround alone does not cover Wrangler's Worker bundle.

For renderer or dependency changes, start the actual local Worker and request
`/health`, then render synthetic mixed-script artifacts with the full fonts in
R2. Also build and exercise the app's direct export path. A health response
proves initialization, not font coverage or rendering. See
[runtime and visual verification](../development/testing-and-quality.md#pdf-runtime-and-visual-verification)
and the [recorded startup reproduction](../../.scratch/clinical-pipeline-audit-2026-10-14/deployment/pdf-runtime/README.md).

Mandatory clinician-review and language notices are explicit presentation
fields, independent of Markdown parsing. The parser retains nested blockquotes,
headings, paragraphs, lists, code text, and GFM tables. Safe HTTPS evidence
links receive PDF annotations and a printed destination list. Textkit/Fontkit
provide shaping, bidirectional ordering, and per-run font fallback; script-aware
line breaking and extra Myanmar leading preserve mixed-script readability.

Tables use equal-width bordered columns, measured cell heights, repeated
headers, and continuation pages for long body cells. They are text tables,
not an HTML/CSS layout engine: merged cells, embedded images, and arbitrary
HTML layouts are unsupported. Very wide tables or a header taller than a page
are outside the supported layout contract and need a simpler source structure.
Font coverage does not translate content or guarantee every possible Unicode
character. Validate representative clinical text and extreme cells visually.

## Immutable derivatives

For all families except Second Opinion, presentation version 2 writes
`reports/{patientId}/{reportType}/{reportId}/presentation-v2.pdf` and includes
`presentationVersion` and `sourceReportId` in R2 metadata. The source report
stays unchanged, and previous R2 objects remain intact. Retries reuse an existing
current-version object only for that exact source artifact.

Second Opinion uses `presentation-v3.pdf` for the patient-safe shared derivative.
Older keys are unavailable for download or email, even to a caregiver; use the
existing free PDF retry for a valid structured source. Unstructured or unsafe
reports cannot be rendered. Do not resubmit a queued email with a substituted
attachment. Drain previous PDF and mail workers before enabling delivery.

Before [migration 0105](database.md#workflow-and-report-migrations), pause PDF
publication and drain old writers. The new Worker [registers ownership](../../app/lib/services/report-pdf-ownership.server.ts)
before uploading. If a late upload returns `report-pdf-owner-gone`, inspect
the [account cleanup job](../architecture/data-and-storage.md#erasing-report-presentations).
The Worker reopens a completed job so it can remove the late object.

If generation fails and D1 cannot record the terminal PDF status, the Worker
requests another delivery. After retry exhaustion, inspect the environment’s
report PDF dead-letter queue for the original report ID.

Use the exact immutable report ID for recovery. Successful generation updates
only that artifact's PDF pointer. Older ready derivatives can be regenerated,
as can failed or missing PDFs; an already-current presentation returns ready
without another render. Recovery preserves the existing authorized analysis
scope and uses revision, source fingerprint, and idempotency checks. It does
not authorize a new paid analysis. Do not delete source rows or objects to
force regeneration. Deploying the renderer does not bulk-regenerate history;
historical inventory and repair follow the
[audit rollout procedure](clinical-pipeline-audit-rollout.md).

### Distribution and recovery authorization

All routes authenticate the actor, resolve the exact report, and check a
capability against that report's patient. Read access alone does not permit
recovery or email delivery.

| Route | Required capability | Result |
| --- | --- | --- |
| `GET /api/reports/:reportType/:reportId/pdf` | `clinical-report.read` | Exact stored PDF, with `private, no-store` caching |
| `POST /api/reports/:reportType/:reportId/pdf/retry` | `analysis.recover` | Current ready presentation, or accepted recovery of that artifact |
| `POST /api/reports/:reportType/:reportId/email` | `document.write` | Persisted delivery request for the selected PDF |

All three apply the shared report-version/evidence distribution gate before
serving or queueing work. Upgrade-required reports return `409`; other blocked
reports return `422`. A generating PDF returns `409` on download/email; failed
PDFs return `410`. Recovery returns `202` when accepted and `503` when recovery
is still pending. Email requests are rate limited and pin the report ID and
PDF R2 key before dispatch. Their `202` response means accepted, not delivered;
scheduled dispatch can recover an interrupted enqueue. Email-copy language
does not translate the attached PDF.

### Effective Language

[PDF data loaders](../../workers/pdf/data-loaders.ts) preserve the durable source
language. Guideline and Second Opinion use the row language before the legacy
queue fallback; Molecular Tumor Board uses its row language. Deep Search uses
manifest/metadata, patient education uses its persisted payload, and trial
search uses its manifest before job/queue language. Structured provenance
prefers `effectiveLanguage` over `language` and retains Requested Language and
recognized fallback reasons. Recovery therefore does not silently switch the
report to the recovering actor's current preference.

The resolved locale controls presentation labels, direction, and PDF metadata.
When recorded provenance requires fallback, an explicit original-artifact
notice carries the language limitation. Rendering support across all sixteen
locales does not establish that the clinical content has been translated.

## Export policy and evidence gates

The canonical Trial Candidate Assessment discussion packet currently has English
clinical labels. A non-English request receives an explicit whole-artifact
English fallback notice, with requested/effective language and the reason;
exact protocol text retains its source language. Authorized V5 exports retain
screening reasons, verified conflicts, criterion evidence and unknowns,
interventions, sites, and contacts. The current presentation policy permits
evidence visibility for every authorized audience. The export route has a
concealment branch before rendering if that policy denies sensitive evidence;
it does not currently conceal evidence solely because the actor is a patient.
Patient-scoped access and review-mutation permissions remain independent. See
[Trial Candidate Assessment](../trial-candidate-assessment.md) for the policy.

Historical Molecular Tumor Board reports lacking persisted
`metadata.groundingStatus` of `verified` or `partial` remain historical, but cannot
be downloaded, emailed, or newly rendered under the current evidence contract.
Regenerate the clinical analysis through the normal authorized workflow; do not
relabel an old report as grounded.

The shared gate also blocks unsupported report versions, invalid current
manifests for the governed analysis engines, and legacy reports when that
engine's V2 contract requires upgrade. Deep Search is checked for unsupported
versions but is exempt from the shared current-manifest/legacy-upgrade checks.
Historical rows remain in the index even when current distribution is blocked.
See [the gate implementation](../../app/lib/services/report-pdf.server.ts).

## Validation

Run `tests/clinical-pipeline/pdf-rendering.test.ts` for actual-byte extraction,
HTTPS annotations, Unicode/glyph bounds across all sixteen locales, mixed
scripts, missing-font failures, and table continuation. Recovery/history tests
exercise source-language retry and exact patient-scoped artifact selection.
Use Poppler on representative generated files to inspect shaping, notices,
column alignment, and pagination. A successful build or nonempty PDF alone is
not layout evidence. This implementation does not claim PDF/UA certification.
