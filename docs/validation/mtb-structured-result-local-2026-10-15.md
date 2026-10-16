# MTB structured-result local validation — October 15, 2026

This records local implementation checks, not a deployment or clinical
validation. The behavior and rollout controls are documented in
[Molecular Tumor Board](../molecular-tumor-board.md).

The subsequent [October 16 production release](mtb-structured-result-production-release-2026-10-16.md)
records remote migration, activation and verification. The rollout state below
describes the earlier local implementation checkpoint.

## Implemented scope

- Shared Zod extraction/result contracts, source-checked tier evidence, cached
  interpretation with deterministic fallback, and a result-derived V2 manifest.
- Nullable structured-result storage, with generated migration 0093 and Drizzle
  journal/snapshot; legacy records require no backfill.
- One localized structured viewer for patient, caregiver, and support audiences,
  responsive evidence disclosures, and dedicated trial-matching links.
- Markdown-derived copy and existing PDF/email distribution; production version
  target stays 7 while prompts 6/7/8 remain compatible during rollout.
- Localized result copy in all 16 locale dictionaries. Copy is split into small
  locale modules to retain the existing module-size limits.

## Verification

- `pnpm lint`: Biome, locale scanning/coverage, D1 writes, module sizes, and
  TypeScript checks pass. Existing nonblocking warnings remain.
- `pnpm build`: app production build passes.
- Staging MTB Worker `wrangler deploy --dry-run`: packaging passes; no deployment.
- `pnpm db:apply`: migration 0093 applied to local D1. Subsequent migration listing
  reports no pending migrations. No remote database was changed.
- Focused worker, server, tier, schema, fallback/cache, viewer, route, legacy,
  and PDF tests pass. Completion refresh reloads the manifest and typed result
  before polling stops; queued/processing refreshes remain lightweight.
- Full suite: 3,231 tests passed, three skipped; one trial-matcher test failed
  during its local test-context setup hook (timeout, followed by cleanup of an
  uninitialized context). This test does not exercise MTB. An isolated rerun of
  `tests/trial-matcher.parallel.test.ts` passed all 36 tests.
- Real-browser synthetic component checks at 375, 768, 1024, and 1440 pixels,
  plus Arabic RTL/dark/reduced-motion at 375 pixels, have no horizontal overflow
  or axe violations. Keyboard Enter expands the evidence disclosure.
- The structured export renders through the production PDFKit implementation.
  Extracted text/page bounds pass; the two-page PDF was rendered with Poppler
  and visually checked.

[Browser captures, results, and synthetic PDF](../../.scratch/mtb-redesign-validation/README.md)
are retained as local evidence. They render the actual component with application
CSS and providers, rather than an authenticated live application session.

## Outstanding environment validation and rollout

`pnpm env:check` cannot pass because this checkout has no `.dev.vars`. Live
Gemini generation and authenticated patient/caregiver/support smoke checks,
including delivery, remain unverified. No email was sent.

Checked-in staging enables both structured flags; production keeps both false.
Apply migration 0093 to the target environment before deploying these readers
and writers. Complete staging validation, then enable the production viewer,
then production generation. Bumping the current version to 8 and removing the
flags belong after rollout. The optional typed PDF-template branch is not
required: distribution continues to consume the derived Markdown.
