import { describe, expect, it } from "vitest";
import {
  extractDatesFromText,
  parseInternationalDate,
} from "~/lib/clinical/international-date-parser";
import { __private__ } from "~/lib/documents/structured-extraction";
import { KNOWN_LANGUAGES } from "~/lib/i18n/config";

const CLEAR_DATES = [
  ["Arabic digits", "٢٠٢٥/٠٩/١٦", "2025-09-16"],
  ["Persian digits", "۲۰۲۵/۰۹/۱۶", "2025-09-16"],
  ["Devanagari digits", "१६/०९/२०२५", "2025-09-16"],
  ["Bengali digits", "১৬/০৯/২০২৫", "2025-09-16"],
  ["Thai digits", "๑๖/๐๙/๒๐๒๕", "2025-09-16"],
  ["Lao digits", "໑໖/໐໙/໒໐໒໕", "2025-09-16"],
  ["Myanmar digits", "၁၆/၀၉/၂၀၂၅", "2025-09-16"],
  ["fullwidth OCR", "２０２５／０９／１６", "2025-09-16"],
  ["OCR spaces and dashes", "2025 – 09 – 16", "2025-09-16"],
  ["CJK spaces", "2025 年 9 月 16 日", "2025-09-16"],
  ["Korean", "2025년 9월 16일", "2025-09-16"],
  ["French punctuation", "16 sept. 2025", "2025-09-16"],
  ["Spanish connectors", "16 de septiembre de 2025", "2025-09-16"],
  ["German punctuation", "16. September 2025", "2025-09-16"],
  ["Russian inflected month", "16 сентября 2025", "2025-09-16"],
  ["Arabic Gregorian month", "١٦ سبتمبر ٢٠٢٥", "2025-09-16"],
  ["Indonesian month", "16 September 2025", "2025-09-16"],
  ["Thai Gregorian month", "16 กันยายน 2025", "2025-09-16"],
  ["Vietnamese", "16 tháng 9 2025", "2025-09-16"],
  ["Reiwa", "令和7年9月16日", "2025-09-16"],
  ["Reiwa first year", "令和元年5月1日", "2019-05-01"],
  ["Heisei", "平成31年4月30日", "2019-04-30"],
  ["ROC", "民國114年9月16日", "2025-09-16"],
  ["Buddhist year first", "พ.ศ. 2568-09-16", "2025-09-16"],
  ["Buddhist marker without space", "พ.ศ.2568-09-16", "2025-09-16"],
  ["Buddhist day first", "16/09/2568 B.E.", "2025-09-16"],
  ["printed local timestamp day", "2025-09-16T23:30:00-07:00", "2025-09-16"],
  ["positive timestamp offset", "2025-09-16T00:30:00+14:00", "2025-09-16"],
  [
    "RTL controls",
    "\u200f٢٠٢٥\u200f/\u200f٠٩\u200f/\u200f١٦\u200f",
    "2025-09-16",
  ],
  ["decomposed accents", "16 fe\u0301vrier 2025", "2025-02-16"],
  ["supplementary-plane decimal digits", "𝟚𝟘𝟚𝟝/𝟘𝟡/𝟙𝟞", "2025-09-16"],
] as const;

function normalizeRecord(text: string, date: string) {
  return __private__.normaliseStructuredPayload(
    {
      documentDate: date,
      labResults: [{ name: "Hemoglobin", value: 9.8, unit: "g/dL", date }],
      timelineEvents: [
        { eventType: "test", title: "CBC report", eventDate: date },
      ],
    },
    undefined,
    text,
  );
}

describe("worldwide clinical dates", () => {
  it.each(KNOWN_LANGUAGES)(
    "round-trips Gregorian month formats for $code",
    ({ code }) => {
      for (let month = 1; month <= 12; month += 1) {
        for (const width of ["long", "short"] as const) {
          const date = new Date(Date.UTC(2025, month - 1, 16));
          const formatted = new Intl.DateTimeFormat(code, {
            calendar: "gregory",
            timeZone: "UTC",
            year: "numeric",
            month: width,
            day: "numeric",
          }).format(date);
          const expected = date.toISOString().slice(0, 10);
          expect(parseInternationalDate(formatted), formatted).toBe(expected);
          expect(
            extractDatesFromText(`Report Date: ${formatted}`),
            formatted,
          ).toContain(expected);
          expect(
            normalizeRecord(`Report Date: ${formatted}`, expected).labResults[0]
              ?.observedAt,
            formatted,
          ).toBe(expected);
        }
      }
    },
  );
  it.each(CLEAR_DATES)("parses and grounds %s", (_name, input, expected) => {
    expect(parseInternationalDate(input)).toBe(expected);
    expect(extractDatesFromText(`Report Date: ${input}`)).toContain(expected);
    const result = normalizeRecord(`Report Date: ${input}`, expected);
    expect(result.documentDate).toBe(expected);
    expect(result.labResults[0]?.observedAt).toBe(expected);
    expect(result.timelineEvents[0]?.eventDate).toBe(expected);
    expect(result.dateReview).toEqual({
      omittedLabResultsMissingDate: 0,
      omittedTimelineEventsMissingDate: 0,
    });
  });

  it.each([
    "03/04/2025",
    "03-04-2025",
    "03.04.2025",
    "03_04_2025",
    "٠٣/٠٤/٢٠٢٥",
    "03 / 04 / 2025",
  ])("requires review for ambiguous ordering: %s", (input) => {
    expect(parseInternationalDate(input)).toBeNull();
    const result = normalizeRecord(`Report Date: ${input}`, "2025-04-03");
    expect(result.documentDate).toBeNull();
    expect(result.labResults).toHaveLength(0);
    expect(result.timelineEvents).toHaveLength(0);
    expect(result.dateReview).toEqual({
      omittedLabResultsMissingDate: 1,
      omittedTimelineEventsMissingDate: 1,
    });
  });

  it.each([
    "令和元年4月30日",
    "平成31年5月1日",
    "2025-02-30",
    "2025-09-16T25:00:00Z",
    "2025-09",
    "2025",
    "16/09/25",
    "1447/03/24 AH",
    "1404/06/25 هجری شمسی",
    "16/09/2568",
    "16 listopad 2025",
    "②⓪②⑤/⓪⑨/①⑥",
    "農曆2025年9月16日",
    "令和2025年9月16日",
    "1/1/2483 B.E.",
    "CROC114/09/16",
    "2025-09-16 AH",
    "2025年9月16日 Lunar",
    "09 16 2025",
    "16 09 2025",
    "2025 09 16",
  ])("does not guess unsupported or invalid values: %s", (input) => {
    expect(parseInternationalDate(input)).toBeNull();
    const result = normalizeRecord(`Report Date: ${input}`, "2025-09-16");
    expect(result.documentDate).toBeNull();
    expect(result.labResults).toHaveLength(0);
  });

  it.each([
    "Informe previo:\nFecha del informe: 2025-09-16",
    "Rapport précédent:\nDate du compte rendu: 2025-09-16",
    "التقرير السابق:\nتاريخ التقرير: 2025-09-16",
    "**Referenced reports**:\n**Report Date**: 2025-09-16",
    "次回予約: 2025-09-16",
    "วันนัด: 2025-09-16",
    "موعد: 2025-09-16",
  ])("does not use translated prior or scheduled dates: %s", (text) => {
    const result = normalizeRecord(text, "2025-09-16");
    expect(result.documentDate).toBeNull();
    expect(result.labResults).toHaveLength(0);
  });

  it("keeps equal numeric day and month unambiguous", () => {
    expect(parseInternationalDate("05/05/2025")).toBe("2025-05-05");
    expect(
      normalizeRecord("Report Date: 05/05/2025", "05/05/2025").labResults[0]
        ?.observedAt,
    ).toBe("2025-05-05");
  });

  it.each([
    "Fecha del informe",
    "Date du compte rendu",
    "Berichtsdatum",
    "報告日",
    "보고일",
    "Tanggal laporan",
    "Tarikh laporan",
    "วันที่รายงาน",
    "Ngày báo cáo",
    "تاريخ التقرير",
    "Tarehe ya ripoti",
    "ວັນທີລາຍງານ",
    "အစီရင်ခံသည့်ရက်စွဲ",
  ])("recognizes a localized report label: %s", (label) => {
    expect(
      __private__.resolveDocumentDate(null, `**${label}**: 20250916`),
    ).toMatchObject({
      value: "2025-09-16",
      source: "document_date",
      confidence: "high",
    });
  });

  it.each([
    "Fecha de nacimiento",
    "Date de naissance",
    "Geburtsdatum",
    "生年月日",
    "생년월일",
    "Tanggal lahir",
    "Tarikh lahir",
    "วันเกิด",
    "Ngày sinh",
    "تاريخ الميلاد",
    "Tarehe ya kuzaliwa",
  ])("does not use a localized birth date: %s", (label) => {
    const result = normalizeRecord(`**${label}**: 2025-09-16`, "2025-09-16");
    expect(result.documentDate).toBeNull();
    expect(result.labResults).toHaveLength(0);
  });

  it("shares scanner support with title fallback while keeping provenance", () => {
    expect(
      __private__.resolveStructuredDateFallback({
        documentTitle: "CBC_٢٠٢٥-٠٩-١٦.pdf",
        uploadDate: null,
      }),
    ).toEqual({ value: "2025-09-16", source: "title_date" });
  });

  it("preserves original offsets when matching normalized date typography", () => {
    const text = "患者\nReport Date: ٢٠٢٥/٠٩/١٦\nFollow-up Date: ٢٠٢٦/٠٩/١٦";
    expect(normalizeRecord(text, "2025-09-16").labResults[0]?.observedAt).toBe(
      "2025-09-16",
    );
    expect(normalizeRecord(text, "2026-09-16").labResults[0]).toMatchObject({
      observedAt: "2025-09-16",
      observedAtSource: "document_date",
    });
  });
});
