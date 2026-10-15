# PDF and report presentation remediation

Historical implementation evidence recorded before deployment. For the final
status and later runtime fixes, see the [resolution ledger](RESOLUTION.md) and
[staging/production release record](../../docs/validation/clinical-pipeline-audit-production-release-2026-10-14.md).

Status: RPDF-1 through RPDF-9 implemented and locally verified. No deployment,
remote font upload, or production regeneration was performed. Original audit
fixtures are preserved; repaired synthetic outputs are in `pdf-remediated/`.

| Finding | Remediation | Evidence |
| --- | --- | --- |
| RPDF-1 | Recursive blockquote parsing; explicit localized safety/language notices independent of Markdown, including direct trial PDFs | Actual PDF byte tests require first-page warning and nested quotation; all locale page-one PNGs show amber notices |
| RPDF-2 | Shared textkit/fontkit shaping and bidi, per-run font fallback, six pinned Noto font assets, fail-retry on missing/invalid/uncovered fonts; version-2 derivatives | 16 locale PDFs plus Arabic/English and CJK/Lao mixed fixtures; extracted Unicode, glyph bounds, no replacement/NUL glyphs; font failure tests; Arabic/Thai/Myanmar screenshots; Wrangler staging dry-run |
| RPDF-3 | Styled runs and HTTPS annotations, including nested lists/table cells; visible full-URL reference directory; raw Markdown no longer duplicated in linked lists | PDF annotation destinations, extracted URLs, Helvetica bold/oblique resources, parser regression and visible qualifiers |
| RPDF-4 | Measured wrapped cells, aligned bordered columns, repeating headers, split long rows, first-header/row keep rule | 12-page table corpus including a row spanning several pages; continuation PNGs; text retention/header/bounds tests; German first-row regression |
| RPDF-5 | Direct trial PDF consumes common governed discussion projection; V5 reasons, exact criterion/unknown/conflict details, interventions and sites/contacts retained | Actual V5 PDF extraction checks unique clinical markers and contact; patient-redacted projection excludes sensitive markers; real en/es/zh request fixtures |
| RPDF-6 | New patient/support artifact routes resolve exact immutable ID with patient-workspace capability and explicit patient predicate; family cards remain latest | Two distinct artifacts in all five families, both index scopes, exact selected content/download ID, another patient's ID rejected |
| RPDF-7 | PDF loaders use immutable manifest/metadata/job language before queue fallback; original requested/effective language provenance retained | Actual free patient recovery for Spanish Deep Search, education and trial followed by real PDF extraction; unsupported `xx` remains visible as fallback |
| RPDF-8 | Safety warning and priority/certainty/status labels in all sixteen dictionaries, including plain-text export; English trial packet explicitly identifies whole-artifact fallback | Spanish/Arabic component and copied-export assertions; real Spanish/Chinese trial PDFs show requested/effective language and English policy |
| RPDF-9 | Caregiver guideline passes `headingLevel="h2"` | Deferred report rendered within shell; exactly one page h1 and correctly named report h2 |

Additional coordinated changes: inherited-risk `not_assessed` is localized in
HolisticCareTab and guideline Markdown with no assessed-risk counseling callout.
Old MTB artifacts missing persisted `groundingStatus: verified|partial` are
retained but blocked from current PDF rendering, downloading and emailing.

## Verification

- Targeted regression command passed **17 test files, 121 tests** (final result in
  `pdf-regressions-final.log`), including real PDF extraction/annotations and
  source-language recovery against the test D1 schema.
- `pdf-remediated/pdf-inspection.json` records 22 actual outputs: sixteen
  locales, two mixed-script fixtures, a twelve-page table, and three direct V5
  trial requests. Every PDF has zero replacement and NUL characters in pypdf
  extraction. Trial requests consistently declare effective document language
  `en`; other locale PDFs declare their effective language.
- Poppler rendered all first pages and representative continuation pages;
  contact sheets plus full Arabic, Thai, Myanmar, German first-row and trial
  Chinese-request pages were inspected. Visual feedback fixed Myanmar line
  spacing and orphaned first table headers before the final corpus.
- `wrangler deploy --dry-run --config wrangler.pdf.jsonc --env staging` passed;
  bundle evidence is in `pdf-bundle.log`. This validates packaging only.
- All six full production font checksums passed the actual preparation script
  (`pdf-font-validation.log`).
- Pinned direct dependency/lock consistency checked with frozen lockfile-only
  install (`pdf-lock-validation.log`); no version bump to existing transitive
  font/textkit versions. Authored source Biome checks passed (the existing email
  route's `runtimeEnv!` warning predates this change).
- Typecheck outcome is in `pdf-typecheck-final.log`; root owns repository-wide
  final test/lint reconciliation.

## Rollout prerequisites and limits

See `docs/operations/report-pdf.md` and the parent rollout inventory/runbook.
Provision the checksum-pinned full fonts in each target R2 bucket before release;
missing assets intentionally cause retryable PDF failures. The test font subsets
must never be uploaded. No new binding/secret is required. The authorized retry
endpoint accepts old ready PDF derivatives, producing a new `presentation-v2.pdf`
without rewriting source artifacts or deleting old objects. This task does not
claim deployed multilingual readiness or bulk repair of historical PDFs.

These checks do not certify PDF/UA, clinical translation accuracy, or live
patient browser behavior. Source protocol language is preserved, and the
English trial clinical-label fallback is explicit. Scratch reproduction sources
are `.ts.txt` to keep them out of application compilation and lint; temporarily
restore the suffix to execute them. Production font downloads are reproducible
from `config/pdf-fonts.json` and `scripts/pdf/prepare-fonts.mjs`.
