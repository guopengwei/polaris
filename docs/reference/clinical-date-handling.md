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
| Gregorian year-first dates, including compact `YYYYMMDD` | Normalize to ISO. Compact body dates require an explicit recognized clinical label, including Markdown, a bare next-line value, or the matching column header in a well-formed Markdown table. |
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

For a report with several dates, Polaris selects its labeled report date.
Signing, issuance and finalization dates take second priority, followed by
collection and exam/service dates. When both the report and an addendum label
their report date, the main report supplies the document date. Recognized
translated labels follow the same order. Polaris excludes birth dates,
identifiers, prior reports and scheduling fields. Unrecognized source
conventions can require manual review.

Table dates belong to their own column. A header must precede the Markdown
separator in a contiguous table with matching column counts; escaped pipes do
not create columns. The same parser and exclusions apply to inline and table
dates. An empty report-date column cannot borrow a date from another column.
Different report or issuance dates at the highest matching priority leave the
document date unresolved, whether they appear in text, tables or both.
Repeated labels with the same date agree. Conflicting dates in a collection or
service column also stay unresolved. Individually supported lab and event dates
remain usable. Receipt and registration dates are administrative.

OCR can merge a date header with a result or reference-range header. A merged
header with one recognized current-date role retains that date evidence.
Merged birth, receipt, prior-report or multiple current-date roles remain
unresolved; Polaris does not guess which role a shared value belongs to.

Hijri, Persian/Jalali, lunar and other unsupported calendars are not converted
by a model guess or a JavaScript `Date.parse` fallback. No claim of universal
calendar coverage is made. The original extracted text remains available for
review, including precision or conventions that the date-only fields cannot
represent.

During upload or reprocessing, each lab result and timeline event keeps its
own source-supported date. When an entry lacks one, it inherits the report's
unambiguous labeled report or issuance date, including when that date appears
in another extraction chunk of the same document. Polaris records the inherited
value with `document_date` provenance and high confidence. A separately dated
biopsy or addendum keeps its `entry_date` provenance. A scoped, manually
confirmed date takes precedence for entries that need a fallback.

When a report date resolves these entries, processing continues without a date
review or a second provider request. If only a collection or service date is
available and row dates still need evidence, one provider request per chunk can
propose date-only corrections. Each correction needs an exact source quotation
containing the date and a date already accepted by the source validator.
Clinical names, values, descriptions and already supported dates remain intact.
Entries that remain unresolved trigger `missing_clinical_dates` review.
Conflicting report dates require source-specific evidence or manual confirmation
for undated entries. Filename-only fallback retains medium-confidence
`title_date` provenance. Upload timestamps cannot establish a clinical date.

The extraction prompt permits an empty timeline when no actual clinical event
is stated. Panel coverage lists and reference explanations do not establish a
performed test, a positive/negative patient finding, or a dated clinical event.
Actual findings without a supported date or applicable fallback remain undated
for review.

Worker extraction metadata retains `dateValidation` counts for omitted lab and
timeline dates, correction attempts and applied corrections. These diagnostics
contain no findings, source quotations or provider response bodies.

Readiness does not require optional document-date metadata when no clinical
facts were omitted for missing dates. A ready appendix can therefore have no
document date. Its “Set date” control uses neutral styling; manual-review
records retain the date warning and their guided review link. Document status
polling revalidates workspace loaders when status counts change, keeping the
Needs attention count current even when it started at zero. The desktop record
list measures rendered row heights, so wrapped review actions and larger text
expand their rows without overlapping neighboring records.

Regression coverage in `tests/international-clinical-dates.test.ts` includes
source grounding and exclusions, calendar boundaries, RTL source offsets,
ambiguous month names and all twelve Gregorian months in long and short form
for every Polaris language. Existing extraction/provenance suites remain part
of verification. The [research note](../research/international-clinical-date-handling-2026-10-08.md)
links the primary standards behind these rules.
`tests/structured-extraction.table-dates.test.ts` covers multilingual table
headers, source-column boundaries, conflicting dates and receipt exclusions.
The document UI suites cover optional-date styling and status-triggered parent
loader revalidation.
The date-correction provider-boundary tests cover strict source checks,
unchanged clinical values, supported-date preservation and correction failure.

## Document metadata edits

Editing the document date updates only the document's date and its provenance.
It advances the document revision and invalidates context, but does not
propagate that date to biomarker or timeline rows. Those rows can represent
different clinical days and retain their own source or confirmation history.
A metadata edit is therefore distinct from the guided date-only confirmation
below and from an individual fact correction. See
[Clinical evidence and Patient Snapshots](../architecture/clinical-evidence.md)
for source ownership and correction behavior.

## Date-only confirmation

A missing-date review accepts a valid date and explicit scope confirmation,
without replacing diagnoses, treatments, medications or source text. The
accepted resolution command queues free document reprocessing and supplies a
manual/high fallback only to its matching recovery job. Unsupported or absent
row dates can use that explicitly confirmed date; already source-supported
row dates remain intact. The queue result determines readiness. This action
confirms the date for the scoped entries. An unknown date can remain a saved
draft.
