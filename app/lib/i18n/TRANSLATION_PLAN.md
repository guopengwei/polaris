# Translation maintenance plan

English is the canonical key schema. Every known locale is selectable without
a separate human-approval or release gate. Automated checks still require each
locale to own every `TranslationDictionary` value and preserve placeholders,
markup, and immutable identifiers.

## Required workflow

1. Add or change canonical copy in `locales/en.ts`.
2. Translate the complete affected surface in every candidate locale.
3. Preserve placeholders, Markdown/HTML structure, and immutable identifiers.
4. Record the review method accurately. The 2026-08-20 update used a complete
   AI bilingual review of every locale and surface, including a second medical
   and legal terminology pass, because human review was not available. Do not
   describe this evidence as native-speaker or qualified human review.
5. Store automated review evidence as audit history, not as an availability
   prerequisite.
6. Run `pnpm i18n:check`, focused rendered tests, clinical safety, lint, the
   full test suite, and the build after translation changes.

## Translation rules

- Translate diagnoses, staging, treatments, headings, explanations, and other
  clinical terminology for the intended reader.
- Preserve only immutable identifiers and product names (for example `EGFR`,
  `p.V600E`, and `NCT...`), codes, citation keys, and verbatim source quotes.
- Preserve placeholder tokens exactly, including `{name}` and `{maxFiles}`.
- Preserve authored and source artifacts unchanged. Label automated
  translations as derivatives and retain access to the original.
- Keep PHI out of translation source files, examples, review evidence, and
  observability data.

## Availability rule

Every known locale is available. Unsupported locale requests and runtime
dictionary failures may use English only through the explicit language
resolution contract and visible notice; silent per-key English fallback is
prohibited. Automated review evidence remains subject to user feedback and
correction, and future native-language or specialist review is optional rather
than a gate.
