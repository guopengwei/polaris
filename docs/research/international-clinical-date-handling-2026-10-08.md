# International clinical date handling

Research date: 2026-10-08 (America/Los_Angeles)

## Question and conclusion

How can Polaris recognize dates in worldwide records without silently choosing
the wrong clinical day? Recognize a broad set of deterministic spellings, retain
the original evidence, and keep ordering, calendar, precision, and clinical-role
ambiguity visible. Language, script, patient location, and the uploader's locale
are insufficient evidence for a source record's date convention. These are
implementation recommendations, not a claim of complete worldwide coverage.

## Standards that establish the boundary

- **Digits:** Unicode distinguishes decimal digits (`Numeric_Type=Decimal`,
  values 0–9) from other numeric characters, including superscripts and
  fractions. Decimal digit sets are contiguous ascending ranges. Map decimal
  digits explicitly; do not infer calendar from the script, or turn every
  numeric-looking character into a date digit. This covers Arabic-Indic,
  Eastern Arabic-Indic, Indic, Thai, fullwidth, and supplementary-plane decimal
  digits without treating Chinese numeral words as positional decimal digits.
  [Unicode UAX #44](https://www.unicode.org/reports/tr44/#Numeric_Type)
- **Localized names:** CLDR distinguishes format and stand-alone month forms,
  and wide, abbreviated, and narrow widths. Narrow names need not be unique.
  Its calendar preference data can list multiple calendars for a territory.
  Recognize grammatical month forms and punctuation, but do not treat a
  territory default as proof of a record's convention.
  [Unicode LDML dates](https://unicode.org/reports/tr35/tr35-dates.html#months_days_quarters_eras)
- **Clinical interchange:** DICOM `DA` is Gregorian `YYYYMMDD`; `DT` has
  concatenated date/time components, optional UTC offset, and explicit partial
  precision. An offset-free `DT` belongs to the creating application's local
  time zone unless the dataset supplies its timezone offset. Compact dates are
  therefore a normal clinical representation, but arbitrary eight-digit
  identifiers in OCR still need date context.
  [DICOM PS3.5 §6.2](https://dicom.nema.org/medical/dicom/current/output/chtml/part05/sect_6.2.html)
- **Date versus instant:** FHIR `date` allows year, year-month, or full day and
  has no timezone offset. FHIR `dateTime` requires an offset when time is
  specified. Preserve source precision; a month does not establish its first
  day. For a document's clinical day, preserving the date part as expressed in
  the source is a Polaris recommendation derived from this distinction.
  [FHIR R5 primitive types](https://hl7.org/fhir/R5/datatypes.html#primitive)
- **JavaScript:** `Intl.DateTimeFormat` exposes calendar, numbering system,
  timezone, and formatted parts; it does not provide a date-string parsing API.
  Build validated lexical recognition from locale data using explicit
  `calendar: "gregory"`, `numberingSystem: "latn"`, `timeZone: "UTC"`.
  `Date.parse` permits implementation-specific handling of nonstandard strings
  and inserts missing month/day values. It is unsuitable as an international
  clinical fallback.
  [ECMA-402 DateTimeFormat](https://tc39.es/ecma402/#datetimeformat-objects),
  [ECMA-262 §21.4.3.2](https://www.ecma-international.org/wp-content/uploads/ECMA-262_12th_edition_june_2021.pdf)

## Realistic deterministic support

| Representation | Recommended behavior |
| --- | --- |
| Four-digit Gregorian year first: `2025-09-16`, `2025/9/16`, `2025.09.16`, `20250916` | Parse with strict leap-year/day validation. Require clinical context for compact OCR tokens; retain boundaries so identifiers and longer timestamps do not yield substrings. |
| Unicode decimal equivalents: `٢٠٢٥/٠٩/١٦`, `۲۰۲۵/۰۹/۱۶`, `२०२५/०९/१६`, `২০২৫/০৯/১৬`, `２０２５／０９／１６` | Normalize digits and known separator variants, then apply the same validation. Preserve raw text and indices. |
| Marked Gregorian fields: `2025年9月16日`, `2025년 9월 16일` | Recognize explicit year/month/day field order; refuse an explicitly different calendar marker. |
| Trailing four-digit year: `16/09/2025`, `09/16/2025`, `16.09.2025` | Resolve when only one day/month ordering is valid. Use the same rule for slash, dash, dot, and allowed filename separators. `09/09/2025` has one unique interpretation. |
| `05/06/2025`, `05-06-2025`, `05.06.2025` | Keep both possible dates unresolved unless source evidence explicitly establishes order. Avoid a global DMY or MDY default. An AI-generated ISO date does not establish order. |
| Full/abbreviated localized Gregorian month names with a complete four-digit year | Support bounded, validated locale dictionaries including format/stand-alone variants, combining marks, and conventional punctuation/connectors. Reject ambiguous dictionary tokens unless source locale resolves them. |
| Complete source timestamp, e.g. `2025-09-16T00:30:00+14:00` | Validate the timestamp while retaining `2025-09-16` as the source clinical day. UTC truncation yields `2025-09-15`, which represents a different day. Do not invent a timezone for OCR time without one. |

Month dictionaries must represent ambiguity. `listopad` means November in
Polish and October in Croatian. A last-write-wins merged worldwide dictionary
would silently select the wrong month.
[CLDR Polish data](https://raw.githubusercontent.com/unicode-org/cldr/main/common/main/pl.xml),
[CLDR Croatian data](https://raw.githubusercontent.com/unicode-org/cldr/main/common/main/hr.xml)

## Calendars requiring explicit evidence

Japanese imperial years have Gregorian month/day fields, but year 1 starts at
the era transition. Support named modern eras and validate the entire date
against the era boundaries: Taisho starts 1912-07-30, Showa 1926-12-25, Heisei
1989-01-08, Reiwa 2019-05-01. `元年` means the first era year. Do not infer the
era from a bare short year or single letter. CLDR's current era data is the
preferred boundary source: ICU's prose API description contains stale Heisei
January 7 examples, while CLDR says January 8.
[CLDR calendar era data](https://raw.githubusercontent.com/unicode-org/cldr/main/common/supplemental/supplementalData.xml),
[ICU JapaneseCalendar](https://unicode-org.github.io/icu-docs/apidoc/released/icu4j/com/ibm/icu/util/JapaneseCalendar.html)

ROC/Minguo is Gregorian except for year and era, with year 1 in 1912. Explicit
`民國114年9月16日` can become `2025-09-16` by adding 1911. Bare
`114/09/16` needs a calendar declaration; do not infer it from Chinese language
or three-digit year alone.
[ICU TaiwanCalendar](https://unicode-org.github.io/icu-docs/apidoc/released/icu4j/com/ibm/icu/util/TaiwanCalendar.html),
[Taiwan Ministry of Interior year table](https://www.ris.gov.tw/documents/html/8/1/219.html)

The modern Buddhist calendar implemented by ICU shares Gregorian month/day
fields and adds 543 to the Gregorian year. Explicit Thai `พ.ศ. 2568` in a
complete date can be converted to 2025, subject to day/month ambiguity. Require
an explicit Buddhist calendar/era marker or trustworthy record metadata, rather
than interpreting any year above 2400 as Buddhist.
[ICU BuddhistCalendar](https://unicode-org.github.io/icu-docs/apidoc/released/icu4j/com/ibm/icu/util/BuddhistCalendar.html)

Hijri is lunar; civil, observational, and Umm al-Qura are distinct calculation
types and can disagree. Persian/Solar Hijri is solar, starts around the March
equinox, and has different month/leap-year rules. Neither is a constant year
offset. Bare Arabic/Persian text, `AH`, or `هجري` is insufficient for choosing a
conversion algorithm. Keep these dates in review until an exact calendar
variant and a tested converter are available, or the source supplies a
corroborating Gregorian date. The same restriction applies to Hebrew,
Chinese-lunar, Ethiopian, and other unsupported calendars.
[ICU IslamicCalendar](https://unicode-org.github.io/icu-docs/apidoc/released/icu4j/com/ibm/icu/util/IslamicCalendar.html),
[ICU PersianCalendar](https://unicode-org.github.io/icu-docs/apidoc/released/icu4j/com/ibm/icu/util/PersianCalendar.html)

## Repository audit before this follow-up implementation

The inspected working tree already included the compact-date fix described in
the preceding chat. These findings describe that snapshot, not deployed code:

- `international-date-parser.ts` defaults ambiguous trailing-year dates to DMY.
  Structured extraction blocks slash/dash ambiguity but lets dots bypass that
  guard. Its title and body scanners have separate recognition logic.
- Date regexes use ASCII `\d`, Latin subsets, and ASCII word boundaries. They
  miss decimal digits in other scripts, Cyrillic/Arabic/Indic month words,
  abbreviated month punctuation, and common grammatical/connector forms.
- The direct parser accepts compact `YYYYMMDD`, but `extractDatesFromText` lacks
  a compact scanner. Source body validation has a separate compact scanner and
  requires recognized clinical labels.
- Compact date labels and report-date inference cover English/Chinese. DOB,
  history, prior-comparison, scheduling, and administrative exclusions are also
  limited by language. Adding syntax alone can accidentally anchor translated
  DOB/history dates. Extend clinical-role recognition as a coordinated change.
- `resolveObservedDate` and `normaliseDateLike` can fall back to arbitrary
  `new Date` parsing through `isValidDateString`; `formatIsoDate` truncates UTC.
  This can bypass deterministic rejection, normalize invalid dates, invent
  missing precision, or change the source clinical day.
- Gregorian range 1900–2100 is a product constraint, not a universal calendar
  rule. Apply it after a supported calendar conversion, while keeping
  unsupported calendar markers from being stripped before date recognition.

Relevant sources:
[`international-date-parser.ts`](../../app/lib/clinical/international-date-parser.ts),
[`structured-extraction.ts`](../../app/lib/documents/structured-extraction.ts),
[`date-utils.ts`](../../app/lib/clinical/date-utils.ts).

## Useful regression fixtures

The following are proposed fixtures, not assertions about existing support:

| Source text | Expected outcome |
| --- | --- |
| `* **报告时间**：20250916` | Report date `2025-09-16`; Markdown does not erase date context. |
| `Report date: ٢٠٢٥/٠٩/١٦` | `2025-09-16`; decimal-script normalization. |
| `报告日期：２０２５／０９／１６` | `2025-09-16`; fullwidth digits/separators. |
| `Report date: 05.06.2025` with model output `2025-06-05` | Ambiguous; model output must not certify ordering. |
| `Report date: 09/09/2025` | `2025-09-09`; equal fields have one interpretation. |
| `16 сентября 2025 г.`; `16 вересня 2025 р.`; `16. rujna 2025.`; `16 সেপ্টেম্বর, 2025` | `2025-09-16` when complete localized grammar is supported. |
| `16 listopad 2025` without source locale | Unresolved month collision. |
| `令和元年5月1日`; `平成31年4月30日` | `2019-05-01`; `2019-04-30`. |
| `令和元年4月30日`; `平成31年5月1日` | Reject dates outside the stated era. |
| `民國114年9月16日`; bare `114/09/16` | Convert the explicit era; keep the bare year unresolved. |
| `16/09/2568 พ.ศ.`; bare `16/09/2568` | Convert the explicit Buddhist era; keep the unlabeled calendar unresolved. |
| `تاريخ التقرير: ١٤٤٧/٠٣/٢٤ هـ`; `تاریخ گزارش: ۱۴۰۴/۰۶/۲۵` | Unsupported/ambiguous calendar requires review; do not apply Gregorian or constant-offset conversion. |
| `Report date: 2025-09`; `Report date: 2025` | Preserve partial precision; no invented first day. |
| `Report date: 2025-09-16T00:30:00+14:00` | Source clinical day remains September 16. |
| `Report date: 2025-02-29`; `Report date: 2024-02-29` | Reject invalid day; accept valid leap day. |
| `Patient ID: 20250916`; `Accession: A20250916B` | Do not create a clinical date from an identifier. |
| `Fecha de nacimiento: 16/09/2025` beside undated results | Do not anchor results to date of birth. |

The localized month examples were also inspected using the local Node runtime's
`Intl.DateTimeFormat` with explicit Gregorian calendar, Latin digits, and UTC.
Record the runtime/ICU version when turning these into a deployment qualification
corpus, since built-in locale data is a runtime dependency.
