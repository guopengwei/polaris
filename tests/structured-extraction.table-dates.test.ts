import { describe, expect, it } from "vitest";
import { __private__ } from "~/lib/documents/structured-extraction";

function normalize(text: string, date = "2025-09-16") {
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

describe("source dates in clinical tables", () => {
  it.each([
    "报告时间 / 字符结果",
    "报告时间 / 参考值",
    "Report Date / Reference Range",
    "Report Time / Reference Range",
    "Befunddatum / Referenzwert",
    "Fecha del informe / Resultado",
    "تاريخ التقرير / النتيجة",
  ])("recognizes a clinical date in the merged OCR header %s", (header) => {
    const text = `| Panel | ${header} |\n| --- | --- |\n| CBC | 20250916 |`;
    expect(normalize(text).documentDate).toBe("2025-09-16");
    expect(normalize(text).labResults[0]?.observedAt).toBe("2025-09-16");
    expect(__private__.resolveDocumentDate(null, text)?.value).toBe(
      "2025-09-16",
    );
  });

  it.each([
    "Date of birth / Report Date",
    "Received Date / Report Date",
    "Prior Report Date / Report Date",
    "Collection Date / Report Date",
  ])(
    "does not choose a date role from the ambiguous merged header %s",
    (header) => {
      const text = `| Panel | ${header} |\n| --- | --- |\n| CBC | 2025-09-16 |`;
      expect(normalize(text).documentDate).toBeNull();
      expect(normalize(text).labResults).toHaveLength(0);
    },
  );

  it.each(["报告时间", "Report Date", "Fecha del informe", "تاريخ التقرير"])(
    "grounds compact dates in a %s column",
    (label) => {
      const text = [
        `| Panel | Specimen | Operator | ${label} | Finding |`,
        "| :--- | :--- | :--- | :--- | :--- |",
        "| CBC | Blood | A | 20250916 | Hemoglobin 9.8 g/dL |",
        "| | | | | Platelets |",
      ].join("\n");
      const result = normalize(text);
      expect(result.documentDate).toBe("2025-09-16");
      expect(result.labResults[0]?.observedAt).toBe("2025-09-16");
      expect(result.timelineEvents[0]?.eventDate).toBe("2025-09-16");
      expect(result.dateReview).toEqual({
        omittedLabResultsMissingDate: 0,
        omittedTimelineEventsMissingDate: 0,
      });
      expect(__private__.resolveDocumentDate(null, text)?.value).toBe(
        "2025-09-16",
      );
    },
  );

  it.each([
    "Patient ID",
    "出生日期",
    "Fecha de nacimiento",
    "Prior Report Date",
    "Appointment Date",
    "收到日期",
  ])("does not turn a %s column into a clinical date", (label) => {
    const text = `| Panel | ${label} |\n| --- | --- |\n| CBC | 20250916 |`;
    const result = normalize(text);
    expect(result.documentDate).toBeNull();
    expect(result.labResults).toHaveLength(0);
    expect(result.dateReview.omittedLabResultsMissingDate).toBe(1);
  });

  it("keeps date-like identifiers separate from the report date column", () => {
    const text =
      "| Patient ID | 报告时间 |\n| --- | --- |\n| 20250917 | 20250916 |";
    expect(normalize(text).documentDate).toBe("2025-09-16");
    expect(normalize(text, "2025-09-17").labResults[0]).toMatchObject({
      observedAt: "2025-09-16",
      observedAtSource: "document_date",
    });
  });

  it("does not use dates in tables of referenced reports", () => {
    const text =
      "Referenced reports:\n| Panel | Report Date |\n| --- | --- |\n| CBC | 20250916 |";
    expect(normalize(text).documentDate).toBeNull();
    expect(normalize(text).labResults).toHaveLength(0);
  });

  it("does not infer one document date from conflicting report dates", () => {
    const text =
      "| Panel | 报告时间 |\n| --- | --- |\n| CBC | 20250916 |\n| Chemistry | 20250917 |";
    expect(__private__.resolveDocumentDate(null, text)).toBeNull();
    expect(normalize(text).documentDate).toBeNull();
    expect(normalize(text).labResults[0]?.observedAt).toBe("2025-09-16");
  });

  it.each([
    "2025-09-16",
    "٢٠٢٥٠٩١٦",
    "16 septembre 2025",
    "2025-09-16T23:30:00-07:00",
  ])("uses the international parser for a table value %s", (date) => {
    const text = `| Panel | **Report Date** |\n| --- | --- |\n| CBC | ${date} |`;
    expect(normalize(text).documentDate).toBe("2025-09-16");
  });

  it.each([
    "Date of birth",
    "Patient ID",
    "Received date",
    "Received time",
    "收到日期",
    "Fecha de recepción",
    "Date de réception",
    "تاريخ الاستلام",
    "Appointment date",
    "Prior report date",
  ])("excludes noncompact dates under %s", (label) => {
    const text = `| Panel | ${label} |\n| --- | --- |\n| CBC | 2025-09-16 |`;
    expect(normalize(text).documentDate).toBeNull();
    expect(normalize(text).labResults).toHaveLength(0);
  });

  it("does not assign a blank report column a date from another column", () => {
    const text = "| Report Date | Value |\n| --- | --- |\n| | 2025-09-16 |";
    expect(__private__.resolveDocumentDate(null, text)).toBeNull();
  });

  it.each([
    "收到日期",
    "Date received",
    "Eingangsdatum",
    "受付日",
    "접수일",
    "Tarikh diterima",
    "Ngày nhận",
  ])("does not use an inline receipt field %s as a report date", (label) => {
    expect(normalize(`* **${label}**: 2025-09-16`).documentDate).toBeNull();
  });

  it("prioritizes the report column over collection and exam dates", () => {
    const text =
      "| Exam Date | Collection Date | Report Date |\n| --- | --- | --- |\n| 20250914 | 20250915 | 20250916 |";
    expect(normalize(text, "2025-09-15").documentDate).toBe("2025-09-16");
  });

  it("preserves column positions with escaped pipes and optional outer pipes", () => {
    const text =
      "Panel | Report Date\r\n--- | ---\r\nCBC \\| Chemistry | 20250916";
    expect(normalize(text).documentDate).toBe("2025-09-16");
  });

  it("does not borrow dates from a malformed or different table", () => {
    const text =
      "| Report Date | Patient ID |\n| --- | --- |\n| | 20250916 |\n\n| Panel | Value |\n| --- | --- |\n| CBC | 20250916 |";
    expect(normalize(text).documentDate).toBeNull();
    expect(normalize(text).labResults).toHaveLength(0);
  });

  it.each([
    "| Panel | Report Date |\n| --- | --- |\n| CBC | Extra | 20250916 |",
    "| Panel | Report Date |\n\n| CBC | 20250916 |",
    "| Panel | Report Date |\n| CBC | 20250916 |",
  ])("rejects a date with no valid same-column header", (text) => {
    expect(normalize(text).documentDate).toBeNull();
    expect(normalize(text).labResults).toHaveLength(0);
  });
});
