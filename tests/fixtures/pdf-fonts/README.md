# Synthetic PDF font fixtures

Noto fonts, under the SIL Open Font License in `OFL.txt`. These test-only subsets
preserve all OpenType layout features and glyphs used by the sixteen locale
dictionaries. The full upstream font URLs and SHA-256 checksums are pinned in
`config/pdf-fonts.json`. Production downloads the full assets with
`scripts/pdf/prepare-fonts.mjs`; do not upload these test subsets to R2.

Subsets were produced with fontTools.subset (all layout features enabled), from
the pinned upstream binaries and the text of `app/lib/i18n/locales/*.ts`.
