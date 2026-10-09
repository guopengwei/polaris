import { describe, expect, it } from "vitest";

import { __private__ } from "~/lib/documents/structured-extraction";

function normaliseDocumentDate(input: string | null) {
  return __private__.normaliseStructuredPayload(
    {
      documentDate: input,
    },
    undefined,
    typeof input === "string" ? `Report Date: ${input}` : undefined,
  );
}

describe("structured extraction - international date formats", () => {
  describe("US lab formats", () => {
    it("normalizes Quest Diagnostics format (MM/DD/YYYY)", () => {
      const result = normaliseDocumentDate("01/15/2025");

      expect(result.documentDate).toBe("2025-01-15");
    });

    it("normalizes US format with dashes (MM-DD-YYYY)", () => {
      const result = normaliseDocumentDate("12/31/2024");

      expect(result.documentDate).toBe("2024-12-31");
    });
  });

  describe("European lab formats", () => {
    it("normalizes European format with slashes (DD/MM/YYYY)", () => {
      const result = normaliseDocumentDate("15/01/2025");

      expect(result.documentDate).toBe("2025-01-15");
    });

    it("normalizes European format with dots (DD.MM.YYYY)", () => {
      const result = normaliseDocumentDate("15.01.2025");

      expect(result.documentDate).toBe("2025-01-15");
    });

    it("normalizes European format with dashes (DD-MM-YYYY)", () => {
      const result = normaliseDocumentDate("31-12-2024");

      expect(result.documentDate).toBe("2024-12-31");
    });
  });

  describe("LabCorp and international lab formats", () => {
    it("normalizes LabCorp format (DD-Mon-YYYY)", () => {
      const result = normaliseDocumentDate("15-Jan-2025");

      expect(result.documentDate).toBe("2025-01-15");
    });

    it("normalizes uppercase month abbreviations", () => {
      const result = normaliseDocumentDate("15-JAN-2025");

      expect(result.documentDate).toBe("2025-01-15");
    });

    it("normalizes various month abbreviations", () => {
      const tests = [
        { input: "15-Feb-2025", expected: "2025-02-15" },
        { input: "10-Mar-2025", expected: "2025-03-10" },
        { input: "05-Apr-2025", expected: "2025-04-05" },
        { input: "20-Dec-2024", expected: "2024-12-20" },
      ];

      for (const test of tests) {
        const result = normaliseDocumentDate(test.input);
        expect(result.documentDate).toBe(test.expected);
      }
    });
  });

  describe("Asian hospital formats", () => {
    it.each(["2025-09-16", "20250916"])(
      "keeps clinical dates supported by a compact Chinese report date (%s)",
      (modelDate) => {
        const result = __private__.normaliseStructuredPayload(
          {
            documentDate: modelDate,
            labResults: [
              { name: "CEA", value: 10, unit: "ng/mL", date: modelDate },
            ],
            timelineEvents: [
              {
                eventType: "test",
                title: "Tumor marker test",
                eventDate: modelDate,
              },
            ],
          },
          undefined,
          "* **报告时间**：20250916",
        );

        expect(result.documentDate).toBe("2025-09-16");
        expect(result.labResults).toHaveLength(1);
        expect(result.labResults[0]).toMatchObject({
          observedAt: "2025-09-16",
          observedAtSource: "entry_date",
          observedAtConfidence: "high",
        });
        expect(result.timelineEvents).toHaveLength(1);
        expect(result.dateReview).toEqual({
          omittedLabResultsMissingDate: 0,
          omittedTimelineEventsMissingDate: 0,
        });
      },
    );

    it.each([
      "报告时间：20250916",
      "* **报告时间**：20250916",
      "報告時間：20250916",
      "Report Date: 20250916",
      "Report Date:\n20250916",
    ])("infers a compact report date when the model omits it: %s", (text) => {
      expect(__private__.resolveDocumentDate(null, text)).toMatchObject({
        value: "2025-09-16",
        source: "document_date",
        confidence: "high",
      });
    });

    it.each([
      "Patient ID: 20250916",
      "* **住院号**：20250916",
      "20250916",
      "报告时间：20250230",
      "报告时间：1202509160",
      "报告时间：ABC20250916XYZ",
      "Prior Report Date: 20250916",
      "Referenced reports:\nReport Date: 20250916",
      "Report Date:\nPatient ID: 20250916",
    ])(
      "does not accept compact identifiers or unsupported dates: %s",
      (text) => {
        const result = __private__.normaliseStructuredPayload(
          {
            documentDate: "2025-09-16",
            labResults: [
              { name: "CEA", value: 10, unit: "ng/mL", date: "2025-09-16" },
            ],
          },
          undefined,
          text,
        );
        expect(result.documentDate).toBeNull();
        expect(result.labResults).toHaveLength(0);
        expect(result.dateReview.omittedLabResultsMissingDate).toBe(1);
      },
    );

    it("normalizes Chinese/Japanese format (YYYY年MM月DD日)", () => {
      const result = normaliseDocumentDate("2025年01月15日");

      expect(result.documentDate).toBe("2025-01-15");
    });

    it("normalizes without day character", () => {
      const result = normaliseDocumentDate("2025年1月15");

      expect(result.documentDate).toBe("2025-01-15");
    });

    it("infers traditional Chinese report date labels without model output", () => {
      const result = __private__.resolveDocumentDate(
        null,
        "報告日期: 2025年01月15日",
      );

      expect(result).toEqual({
        value: "2025-01-15",
        source: "document_date",
        confidence: "high",
        note: null,
      });
    });
  });

  describe("Text-based formats", () => {
    it("normalizes English text dates", () => {
      const tests = [
        { input: "January 15, 2025", expected: "2025-01-15" },
        { input: "Jan 15, 2025", expected: "2025-01-15" },
        { input: "15 January 2025", expected: "2025-01-15" },
        { input: "15 Jan 2025", expected: "2025-01-15" },
      ];

      for (const test of tests) {
        const result = normaliseDocumentDate(test.input);
        expect(result.documentDate).toBe(test.expected);
      }
    });

    it("normalizes Spanish text dates", () => {
      const tests = [
        { input: "15 enero 2025", expected: "2025-01-15" },
        { input: "28 febrero 2025", expected: "2025-02-28" },
        { input: "15 diciembre 2025", expected: "2025-12-15" },
      ];

      for (const test of tests) {
        const result = normaliseDocumentDate(test.input);
        expect(result.documentDate).toBe(test.expected);
      }
    });

    it("normalizes French text dates", () => {
      const tests = [
        { input: "15 janvier 2025", expected: "2025-01-15" },
        { input: "28 février 2025", expected: "2025-02-28" },
        { input: "15 décembre 2025", expected: "2025-12-15" },
      ];

      for (const test of tests) {
        const result = normaliseDocumentDate(test.input);
        expect(result.documentDate).toBe(test.expected);
      }
    });

    it("normalizes German text dates", () => {
      const tests = [
        { input: "15 Januar 2025", expected: "2025-01-15" },
        { input: "28 Februar 2025", expected: "2025-02-28" },
        { input: "15 Dezember 2025", expected: "2025-12-15" },
      ];

      for (const test of tests) {
        const result = normaliseDocumentDate(test.input);
        expect(result.documentDate).toBe(test.expected);
      }
    });
  });

  describe("ISO formats (backward compatibility)", () => {
    it("still accepts standard ISO format", () => {
      const result = normaliseDocumentDate("2025-01-15");

      expect(result.documentDate).toBe("2025-01-15");
    });

    it("accepts ISO format with slashes", () => {
      const result = normaliseDocumentDate("2025/01/15");

      expect(result.documentDate).toBe("2025-01-15");
    });
  });

  describe("Invalid formats", () => {
    it("rejects completely invalid dates", () => {
      const result = normaliseDocumentDate("not a date");

      expect(result.documentDate).toBeNull();
    });

    it("rejects invalid date values", () => {
      const tests = [
        "2025-02-30", // Feb 30 doesn't exist
        "2025-13-01", // Month 13 doesn't exist
        "32/01/2025", // Day 32 doesn't exist
      ];

      for (const input of tests) {
        const result = normaliseDocumentDate(input);
        expect(result.documentDate).toBeNull();
      }
    });
  });

  describe("Real-world lab report scenarios", () => {
    it("handles Quest Diagnostics pathology report", () => {
      const result = __private__.normaliseStructuredPayload(
        {
          documentDate: "03/15/2025", // US format (unambiguous - day > 12)
          biomarkers: [
            {
              name: "HER2",
              qualitativeValue: "Positive (3+)",
              date: "03/14/2025", // Collection date (unambiguous)
            },
          ],
        },
        undefined,
        "Report Date: 03/15/2025\nCollection Date: 03/14/2025",
      );

      expect(result.documentDate).toBe("2025-03-15");
      expect(result.biomarkers[0]?.observedAt).toBe("2025-03-14");
    });

    it("handles European lab with dot separators", () => {
      const result = __private__.normaliseStructuredPayload(
        {
          documentDate: "15.03.2025",
          biomarkers: [
            {
              name: "CA 19-9",
              value: 45.2,
              unit: "U/mL",
              date: "13.03.2025",
            },
          ],
        },
        undefined,
        "Report Date: 15.03.2025\nCollection Date: 13.03.2025",
      );

      expect(result.documentDate).toBe("2025-03-15");
      expect(result.biomarkers[0]?.observedAt).toBe("2025-03-13");
    });

    it("handles LabCorp format with month abbreviations", () => {
      const result = normaliseDocumentDate("15-Mar-2025");

      expect(result.documentDate).toBe("2025-03-15");
    });

    it("handles Asian hospital format", () => {
      const result = normaliseDocumentDate("2025年3月15日");

      expect(result.documentDate).toBe("2025-03-15");
    });

    it("handles UK NHS format", () => {
      const result = normaliseDocumentDate("15/03/2025");

      expect(result.documentDate).toBe("2025-03-15");
    });
  });
});
