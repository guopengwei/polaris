# Clinical date handling

Source records can use a different language, date order, numbering system or
calendar from the person viewing them. Polaris does not use the user's display
language or patient location to settle those differences.

`app/lib/clinical/international-date-parser.ts` owns strict parsing and source
token scanning. Structured extraction uses that same scanner for document,
lab and timeline dates and for filename fallback. It preserves source offsets
and validates every date against the Gregorian calendar and the existing
1900–2100 clinical date range.

| Source representation | Behavior |
| --- | --- |
| Gregorian year-first dates, including compact `YYYYMMDD` | Normalize to ISO. Compact body dates require an explicit recognized clinical label, including Markdown or a bare next-line value. |
| Decimal digits in Arabic, Persian, Indic, Thai, Lao, Burmese, fullwidth and other Unicode decimal sets | Normalize digits while preserving source positions. Circled numbers, superscripts and numeral words are not interpreted as date digits. |
| Known separator variants, spacing and RTL controls | Normalize lexical typography without selecting a calendar or date order. |
| Trailing-year numeric dates | Accept when exactly one day/month interpretation is valid. Equal day/month values also have one unique interpretation. Ambiguity applies consistently to slash, dash, dot and underscore separators. |
| Localized Gregorian month names | Recognize long/short and grammatical forms from explicit Gregorian `Intl` locale data, including all sixteen Polaris languages. A spelling that names different months across languages remains unresolved. |
| Chinese/Japanese `年/月/日` and Korean `년/월/일` | Recognize explicit year/month/day field order. |
| Explicit Japanese era names | Convert named Meiji, Taisho, Showa, Heisei and Reiwa dates, including `元年`, with era-boundary validation. |
| Explicit ROC/Minguo | Convert marked `民國`, `民国`, `ROC` or `Minguo` dates by adding 1911 to the year. Bare short years remain unresolved. |
| Explicit modern Buddhist Era | Convert marked `พ.ศ.`, `BE`, `B.E.` or `Buddhist Era` dates by subtracting 543, with order/calendar validation. Dates before 1941 require review because historical new-year conventions differ. |
| Complete ISO timestamps | Validate time/offset and retain the printed local calendar day. A clinical date is not an instant converted to UTC. |
| Partial dates, two-digit years, ambiguous ordering or uncertain calendar conversions | Remain unresolved. Never invent a missing day, century, calendar or timezone. |

Report/issue dates retain priority over collection and exam/service dates.
Recognized translated report labels participate in that priority. Translated
birth/identifier, prior-report and scheduling labels are excluded alongside the
existing English and Chinese rules. This vocabulary is intentionally bounded;
unrecognized source conventions can require manual review.

Hijri, Persian/Jalali, lunar and other unsupported calendars are not converted
by a model guess or a JavaScript `Date.parse` fallback. No claim of universal
calendar coverage is made. The original extracted text remains available for
review, including precision or conventions that the date-only fields cannot
represent.

An undated model entry is not assigned a document date automatically. A model
date must be grounded in source evidence. Filename-only evidence retains
`title_date` provenance with medium confidence; it does not become a report
date. Upload timestamps are not clinical dates. Unsupported lab/timeline
dates trigger `missing_clinical_dates` and keep the document in manual review.

Regression coverage in `tests/international-clinical-dates.test.ts` includes
source grounding and exclusions, calendar boundaries, RTL source offsets,
ambiguous month names and all twelve Gregorian months in long and short form
for every Polaris language. Existing extraction/provenance suites remain part
of verification. The [research note](../research/international-clinical-date-handling-2026-10-08.md)
links the primary standards behind these rules.
