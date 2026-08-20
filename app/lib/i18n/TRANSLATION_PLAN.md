# Translation and locale release plan

English is the canonical key schema. A non-English locale is selectable only
when it owns every value in `TranslationDictionary` and all required review
surfaces in `config/i18n-review-manifest.ts` are approved for the current
source revision. Pending locale sources are never merged into a released user
experience.

## Required workflow

1. Add or change canonical copy in `locales/en.ts`.
2. Translate the complete affected surface in every candidate locale.
3. Preserve placeholders, Markdown/HTML structure, and immutable identifiers.
4. Record the review method accurately. The 2026-08-20 release used a complete
   AI bilingual review of every locale and surface, including a second medical
   and legal terminology pass, because human review was not available. Do not
   describe this evidence as native-speaker or qualified human review.
5. Record reviewer evidence in the review manifest. A canonical source or
   translation-rule change invalidates the revision automatically.
6. Run `pnpm i18n:check`, focused rendered tests, clinical safety, lint, the
   full test suite, and the build before marking the locale released.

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

## Release rule

The locale catalog may contain pending languages, but new selection exposes
only released locales. A pending stored preference remains stored while the
effective language is English and an availability notice is shown. Partial
activation and silent English key fallback are prohibited.

AI-reviewed releases remain subject to user feedback and correction. Future
native-language or specialist review can supersede the AI evidence without
changing the complete-dictionary and fail-closed release requirements.
