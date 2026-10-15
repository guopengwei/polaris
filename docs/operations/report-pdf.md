# Report PDF presentation and recovery

The PDF Worker and direct Trial Candidate Assessment export share the PDFKit
renderer under `workers/pdf/utils/`. Mandatory clinician-review and language
notices are explicit presentation fields; blockquotes, styled inline evidence
links, printed URL references, and paginated tables remain in the exported
artifact. Textkit/fontkit provide shaping, bidi ordering, and per-run fallback.

## Font assets

Before rolling out the renderer, provision all six full Noto assets in the
Worker's R2 bucket under `system/fonts/`. The exact upstream commits and SHA-256
checksums are in `config/pdf-fonts.json`. They cover extended Latin/Greek, CJK,
Arabic, Thai, Lao, and Myanmar in addition to the built-in Latin fonts. Mixed
scripts load every required font. Downloads and embedding failures, uncovered
characters, and invalid shaped glyphs fail retryably instead of publishing
unreadable PDFs. Font loads are request-local; a failed request cannot poison a
later attempt. No new secret or binding is required.

Download and verify locally:

```sh
node scripts/pdf/prepare-fonts.mjs
```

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

## Immutable derivatives

Presentation version 2 writes
`reports/{patientId}/{reportType}/{reportId}/presentation-v2.pdf` and includes
`presentationVersion` and `sourceReportId` in R2 metadata. The source report
stays unchanged, and previous R2 objects remain intact. Retries reuse an existing
version-2 object only for that exact source artifact.

The authenticated `POST /api/reports/:reportType/:reportId/pdf/retry` route accepts
an older ready derivative as a controlled regeneration request, in addition to
failed/missing PDFs. Its existing patient-workspace authorization, report
compatibility, queue, and duplicate-enqueue checks still apply. Use the exact
immutable report ID. Successful generation updates only its PDF pointer. Do
not delete old source rows or objects to force regeneration. This code change
does not bulk-regenerate existing production objects.

Loaders resolve Effective Language from the immutable report manifest, metadata,
or durable job before considering a queue message's legacy fallback. Thus free
patient recovery preserves the original report language. Requested-language and
fallback provenance remain visible when the original request cannot be honored.

## Export policy and evidence gates

The canonical Trial Candidate Assessment discussion packet currently has English
clinical labels. A non-English request receives an explicit whole-artifact
English fallback notice, with requested/effective language and the reason;
exact protocol text retains its source language. Authorized V5 exports retain
screening reasons, verified conflicts, criterion evidence and unknowns,
interventions, sites, and contacts. The export route strips sensitive evidence
before the shared projection renders a patient-authorized packet.

Historical Molecular Tumor Board reports lacking persisted
`metadata.groundingStatus` of `verified` or `partial` remain historical, but cannot
be downloaded, emailed, or newly rendered under the current evidence contract.
Regenerate the clinical analysis through the normal authorized workflow; do not
relabel an old report as grounded.

## Validation

Run `tests/clinical-pipeline/pdf-rendering.test.ts` for actual-byte extraction,
HTTPS annotations, Unicode/glyph bounds across all sixteen locales, mixed
scripts, missing-font failures, and table continuation. Recovery/history tests
exercise source-language retry and exact patient-scoped artifact selection.
Use Poppler on representative generated files to inspect shaping, notices,
column alignment, and pagination. A successful build or nonempty PDF alone is
not layout evidence. This implementation does not claim PDF/UA certification.
