import { describe, expect, it } from "vitest";

import { __private__ } from "~/lib/documents/structured-extraction";

function normaliseDocumentDate(input: string | null, documentText?: string) {
  return __private__.normaliseStructuredPayload(
    {
      documentDate: input,
    },
    undefined,
    documentText ??
      (typeof input === "string" ? `Report Date: ${input}` : undefined),
  );
}

function expectDocumentDateProvenance(
  result: ReturnType<typeof __private__.resolveDocumentDate>,
  value: string,
) {
  expect(result).toEqual({
    value,
    source: "document_date",
    confidence: "high",
    note: null,
  });
}

const SCHEDULING_CURRENT_LABEL_TEXTS = [
  "Follow-up Visit Date: 2025-07-01",
  "Next Scan Date: 2025-07-01",
  "Scheduled Procedure Date: 2025-07-01",
  "Upcoming Visit Date: 2025-07-01",
  "Return Appointment Date: 2025-07-01",
] as const;

const LOCALIZED_SPECIMEN_SAMPLE_DATE_TEXTS = [
  ["simplified specimen date", "标本日期: 2025年6月1日"],
  ["simplified sampling date", "采样日期: 2025年6月1日"],
  ["traditional sample collection date", "樣本採集日期: 2025年6月1日"],
  ["traditional sampling date", "取樣日期: 2025年6月1日"],
] as const;

describe("structured extraction - report date priority", () => {
  it("prefers the report date even when signing and collection appear first", () => {
    const text = [
      "Date Signed: 2025-01-18",
      "Collection Date: 2025-01-10",
      "Date Reported: 2025-01-15",
    ].join("\n");
    expect(normaliseDocumentDate("2025-01-18", text).documentDate).toBe(
      "2025-01-15",
    );
  });

  it.each([
    "Addendum Report Date: 2025-01-18",
    "补充报告日期：2025-01-18",
    "| Panel | Addendum Report Date |\n| --- | --- |\n| CBC | 2025-01-18 |",
  ])("keeps a separately labeled addendum on its own date: %s", (addendum) => {
    const result = __private__.normaliseStructuredPayload(
      {
        timelineEvents: [
          { title: "Report" },
          { title: "Addendum", eventDate: "2025-01-18" },
        ],
      },
      undefined,
      `${addendum}\nReport Date: 2025-01-15`,
    );
    expect(result.documentDate).toBe("2025-01-15");
    expect(result.timelineEvents).toMatchObject([
      { eventDate: "2025-01-15", eventDateSource: "document_date" },
      { eventDate: "2025-01-18", eventDateSource: "entry_date" },
    ]);
  });

  it.each([
    "Report Date: not supplied; Biopsy on 2025-01-15",
    "Report Date: 03/04/2025; Biopsy on 2025-01-15",
    "Hijri Report Date: 2025-01-15",
  ])(
    "leaves findings undated when the report field has no supported value: %s",
    (text) => {
      const result = __private__.normaliseStructuredPayload(
        { timelineEvents: [{ title: "Report" }] },
        undefined,
        text,
      );
      expect(result.documentDate).toBeNull();
      expect(result.dateReview.omittedTimelineEventsMissingDate).toBe(1);
    },
  );

  it.each([
    "Date Reported: 2025-01-16",
    "| Panel | Report Date |\n| --- | --- |\n| CBC | 2025-01-16 |",
  ])(
    "leaves conflicting report dates unresolved across fields and tables",
    (second) => {
      const result = __private__.normaliseStructuredPayload(
        {
          documentDate: "2025-01-15",
          timelineEvents: [{ title: "Report finding" }],
        },
        { value: "2025-01-20", source: "title_date" },
        `Report Date: 2025-01-15\n${second}`,
      );
      expect(result.documentDate).toBeNull();
      expect(result.dateReview.omittedTimelineEventsMissingDate).toBe(1);
    },
  );

  it("prioritizes report date over specimen collection date", () => {
    const result = normaliseDocumentDate(
      "2025-01-15",
      "Report Date: 2025-01-15\nSpecimen Date: 2025-01-10",
    );

    expect(result.documentDate).toBe("2025-01-15");
  });

  it("does not use specimen date when report date is unavailable", () => {
    const result = normaliseDocumentDate(
      "2025-01-10",
      "Specimen Date: 2025-01-10",
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("does not use specimen collection date when report date is unavailable", () => {
    const result = normaliseDocumentDate(
      "2025-01-10",
      "Specimen Collection Date: 2025-01-10",
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("rejects dates from referenced prior reports", () => {
    // The model should NOT extract dates from phrases like
    // "compared to prior CT from 2024-12-01"
    const result = normaliseDocumentDate(null);

    expect(result.documentDate).toBeNull();
  });

  it("handles pathology reports with both report and collection dates", () => {
    const result = normaliseDocumentDate(
      "2025-02-20",
      "Report Finalized: 2025-02-20\nCollection Date: 2025-02-18",
    );

    expect(result.documentDate).toBe("2025-02-20");
  });

  it("keeps a model-recognized report completion prose date over lower-priority collection labels", () => {
    const result = normaliseDocumentDate(
      "2025-04-07",
      "Report completed on 2025-04-07\nCollection Date: 2025-04-05",
    );

    expect(result).toMatchObject({
      documentDate: "2025-04-07",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
    });
  });

  it("handles radiology reports with exam and report dates", () => {
    const result = normaliseDocumentDate(
      "2025-02-03",
      "Report Date: 2025-02-03\nExam Date: 2025-02-01",
    );

    expect(result.documentDate).toBe("2025-02-03");
  });

  it("returns null when no confident date can be determined", () => {
    const result = normaliseDocumentDate(null);

    expect(result.documentDate).toBeNull();
  });

  it("validates date format and normalizes international formats", () => {
    // The system now supports international formats and normalizes them
    const validFormats = [
      { input: "02/14/2025", expected: "2025-02-14" }, // US format
      { input: "14-02-2025", expected: "2025-02-14" }, // European format
      { input: "2025/02/14", expected: "2025-02-14" }, // ISO with slashes
      { input: "14-Feb-2025", expected: "2025-02-14" }, // LabCorp format
    ];

    for (const format of validFormats) {
      const result = normaliseDocumentDate(format.input);

      expect(result.documentDate).toBe(format.expected);
    }

    // Invalid formats should still be rejected
    const result = normaliseDocumentDate("not a date");
    expect(result.documentDate).toBeNull();
  });

  it("falls back to Date Reported when the model omits documentDate", () => {
    const documentText = [
      "Specimen Collected: 20/07/2025",
      "Date Reported: 27/07/2025",
      "Compared to prior CT from 11/04/2026.",
    ].join("\n");

    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-07-27",
    );
  });

  it("does not let a blank report date label steal a prior comparison date", () => {
    const documentText = [
      "Report Date:",
      "Compared to prior CT from 2024-12-01",
    ].join("\n");

    expect(__private__.resolveDocumentDate(null, documentText)).toBeNull();
  });

  it("does not let a blank report date label steal a multiline comparison date", () => {
    const documentText = [
      "Report Date:",
      "Comparison:",
      "CT chest 2024-12-01",
    ].join("\n");

    const result = normaliseDocumentDate(null, documentText);

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("does not let a blank report date label steal patient demographics dates", () => {
    const documentText = [
      "Report Date:",
      "Patient DOB: 1970-01-01",
      "Collection Date: 2025-04-07",
    ].join("\n");

    const result = normaliseDocumentDate(null, documentText);

    expect(result).toMatchObject({
      documentDate: "2025-04-07",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
    });
  });

  it("does not accept model DOB as the document date when collection evidence exists", () => {
    const result = normaliseDocumentDate(
      "1970-01-01",
      "Patient DOB: 1970-01-01\nCollection Date: 2025-04-07",
    );

    expect(result).toMatchObject({
      documentDate: "2025-04-07",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
    });
  });

  it("does not accept model DOB under Chinese birth date labels", () => {
    const result = normaliseDocumentDate(
      "1970-01-01",
      "出生日期: 1970年1月1日\nCollection Date: 2025-04-07",
    );

    expect(result).toMatchObject({
      documentDate: "2025-04-07",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
    });
  });

  it.each(["Reference: 2024-12-01", "Reference date: 2024-12-01"])(
    "does not accept model document dates copied from bare reference fields in %s",
    (documentText) => {
      const result = normaliseDocumentDate("2024-12-01", documentText);

      expect(result).toMatchObject({
        documentDate: null,
        documentDateSource: null,
        documentDateConfidence: null,
      });
    },
  );

  it.each([
    "History Date: 2024-12-01",
    "Clinical history date: 2024-12-01",
    "History CT 2024-12-01",
    ["Medical History:", "CT chest 2024-12-01"].join("\n"),
  ])(
    "does not accept model document dates copied from history fields in %s",
    (documentText) => {
      const result = normaliseDocumentDate("2024-12-01", documentText);

      expect(result).toMatchObject({
        documentDate: null,
        documentDateSource: null,
        documentDateConfidence: null,
      });
    },
  );

  it("does not treat physical exam prose as a document date label", () => {
    const result = normaliseDocumentDate(
      null,
      "Physical exam was unremarkable. Follow-up scheduled for 2025-06-01.",
    );

    expect(result.documentDate).toBeNull();
  });

  it("prefers collection date over a model echo from scheduled follow-up text", () => {
    const result = normaliseDocumentDate(
      "2025-06-01",
      "Follow-up scheduled for 2025-06-01\nCollection Date: 2025-04-07",
    );

    expect(result).toMatchObject({
      documentDate: "2025-04-07",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
    });
  });

  it.each([
    "Follow-up scheduled for 2025-06-01",
    "Follow-up: 2025-06-01",
    "Follow-up Date: 2025-06-01",
    "Follow-up visit on 2025-06-01",
    "follow-up clinic 2025-06-01",
    "Follow up: 2025-06-01",
    "Follow up Date: 2025-06-01",
    "Scheduled: 2025-06-01",
    "Scheduled Date: 2025-06-01",
    "Appointment: 2025-06-01",
    "Appointment Date: 2025-06-01",
    "Accession Date: 2025-06-01",
  ])(
    "rejects model document dates copied from unrelated fields in %s",
    (documentText) => {
      const result = normaliseDocumentDate("2025-06-01", documentText);

      expect(result).toMatchObject({
        documentDate: null,
        documentDateSource: null,
        documentDateConfidence: null,
      });
    },
  );

  it.each(SCHEDULING_CURRENT_LABEL_TEXTS)(
    "rejects scheduling labels that end in current date labels in %s",
    (documentText) => {
      const result = normaliseDocumentDate("2025-07-01", documentText);

      expect(result).toMatchObject({
        documentDate: null,
        documentDateSource: null,
        documentDateConfidence: null,
      });
      expect(__private__.resolveDocumentDate(null, documentText)).toBeNull();
    },
  );

  it.each(["Visit Date: 2025-07-01", "Procedure Date: 2025-07-01"])(
    "keeps plain encounter labels as current document dates in %s",
    (documentText) => {
      const result = normaliseDocumentDate("2025-07-01", documentText);

      expect(result).toMatchObject({
        documentDate: "2025-07-01",
        documentDateSource: "document_date",
        documentDateConfidence: "high",
        documentDateNote: null,
      });
      expectDocumentDateProvenance(
        __private__.resolveDocumentDate(null, documentText),
        "2025-07-01",
      );
    },
  );

  it.each([
    "Follow-up scheduled for 2025-06-01",
    "Follow-up: 2025-06-01",
    "Follow-up Date: 2025-06-01",
    "Follow-up visit on 2025-06-01",
    "follow-up clinic 2025-06-01",
    "Follow up: 2025-06-01",
    "Follow up Date: 2025-06-01",
    "Accession Date: 2025-06-01",
    "Scheduled: 2025-06-01",
    "Scheduled Date: 2025-06-01",
    "Appointment: 2025-06-01",
    "Appointment Date: 2025-06-01",
  ])(
    "does not let a blank report date label steal an unrelated next-line date from %s",
    (nextLine) => {
      const result = normaliseDocumentDate(
        null,
        ["Report Date:", nextLine].join("\n"),
      );

      expect(result).toMatchObject({
        documentDate: null,
        documentDateSource: null,
        documentDateConfidence: null,
      });
    },
  );

  it("keeps a valid bare next-line report date after a blank label", () => {
    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(
        null,
        ["Report Date:", "2025-06-01"].join("\n"),
      ),
      "2025-06-01",
    );
  });

  it("does not let a blank CJK report label steal a lower-priority CJK date", () => {
    const documentText = [
      "报告日期:",
      "检查日期: 2025年04月07日",
      "采集日期: 2025年04月05日",
    ].join("\n");

    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-04-05",
    );
  });

  it("uses CJK label priority over a model documentDate copied from the exam label", () => {
    const documentText = [
      "报告日期:",
      "检查日期: 2025年04月07日",
      "采集日期: 2025年04月05日",
    ].join("\n");

    const result = normaliseDocumentDate("2025-04-07", documentText);

    expect(result).toMatchObject({
      documentDate: "2025-04-05",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
    });
  });

  it("keeps collection priority over model dates copied from later repeated exam labels", () => {
    const documentText = [
      "Collection Date: 2025-04-05",
      "Exam Date: 2025-04-06",
      "Exam Date: 2025-04-07",
    ].join("\n");

    const result = normaliseDocumentDate("2025-04-07", documentText);

    expect(result).toMatchObject({
      documentDate: "2025-04-05",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
    });
  });

  it.each(LOCALIZED_SPECIMEN_SAMPLE_DATE_TEXTS)(
    "does not use localized specimen/sample labels as document dates for %s",
    (_label, documentText) => {
      const result = normaliseDocumentDate("2025-06-01", documentText);

      expect(result).toMatchObject({
        documentDate: null,
        documentDateSource: null,
        documentDateConfidence: null,
      });
      expect(__private__.resolveDocumentDate(null, documentText)).toBeNull();
    },
  );

  it.each([
    ["report label", "2025-03-04", "Report Date: 03/04/2025"],
    ["generic date label", "2025-04-03", "Date: 04/03/2025"],
  ])(
    "rejects model-normalized document dates for ambiguous numeric body evidence in %s",
    (_label, modelDate, documentText) => {
      const result = normaliseDocumentDate(modelDate, documentText);

      expect(result).toMatchObject({
        documentDate: null,
        documentDateSource: null,
        documentDateConfidence: null,
      });
    },
  );

  it("rejects model-normalized document dates for ambiguous numeric body labels", () => {
    const result = normaliseDocumentDate(
      "2025-04-07",
      "Report Date: 04/07/2025",
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("rejects raw ambiguous numeric model document dates even when body text matches", () => {
    const result = normaliseDocumentDate(
      "04/07/2025",
      "Report Date: 04/07/2025",
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("uses lower-priority unambiguous labels instead of model-normalized ambiguous report dates", () => {
    const result = normaliseDocumentDate(
      "2025-04-07",
      ["Report Date: 04/07/2025", "Collection Date: 2025-04-05"].join("\n"),
    );

    expect(result).toMatchObject({
      documentDate: "2025-04-05",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
    });
  });

  it("does not infer a document date from ambiguous numeric body labels", () => {
    const documentText = "Report Date: 04/07/2025";

    expect(__private__.resolveDocumentDate(null, documentText)).toBeNull();

    expect(normaliseDocumentDate(null, documentText)).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it.each([
    ["DD/MM", "Report Date: 13/07/2025"],
    ["MM/DD", "Report Date: 07/13/2025"],
  ])("infers unambiguous numeric %s body labels", (_label, documentText) => {
    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-07-13",
    );
  });

  it.each([
    ["Japanese birth date", "生年月日: 1970年1月1日", "1970-01-01"],
    ["Japanese birth month", "生年月: 1970年1月1日", "1970-01-01"],
    ["Korean birth date", "생년월일: 1970-01-01", "1970-01-01"],
    ["Korean birth month", "생년월: 1970-01-01", "1970-01-01"],
  ])(
    "does not infer document dates from %s labels",
    (_label, documentText, value) => {
      const result = normaliseDocumentDate(value, documentText);

      expect(result).toMatchObject({
        documentDate: null,
        documentDateSource: null,
        documentDateConfidence: null,
      });
    },
  );

  it.each([
    "既往检查:",
    "既往檢查:",
    "既往影像:",
    "既往报告:",
    "既往報告:",
    "参考:",
    "參考:",
    "参考影像:",
    "參考影像:",
  ])(
    "does not infer document dates under CJK prior/reference heading %s",
    (heading) => {
      const result = normaliseDocumentDate(
        "2024-12-01",
        [heading, "CT chest 2024-12-01"].join("\n"),
      );

      expect(result).toMatchObject({
        documentDate: null,
        documentDateSource: null,
        documentDateConfidence: null,
      });
    },
  );

  it.each(["History:", "Clinical History:", "Medical History:"])(
    "does not infer document dates under English history heading %s",
    (heading) => {
      const result = normaliseDocumentDate(
        "2024-12-01",
        [heading, "CT chest 2024-12-01"].join("\n"),
      );

      expect(result).toMatchObject({
        documentDate: null,
        documentDateSource: null,
        documentDateConfidence: null,
      });
    },
  );

  it.each(["history of CT on 2024-12-01", "history of MRI from 2024-12-01"])(
    "does not infer document dates from English history prose %s",
    (documentText) => {
      const result = normaliseDocumentDate("2024-12-01", documentText);

      expect(result).toMatchObject({
        documentDate: null,
        documentDateSource: null,
        documentDateConfidence: null,
      });
      expect(
        __private__.resolveDocumentDate("2024-12-01", documentText),
      ).toBeNull();
    },
  );

  it("uses current labels after an English history section", () => {
    const documentText = [
      "Clinical History:",
      "Prior CT chest 2024-12-01",
      "Findings:",
      "Report Date: 2025-04-07",
    ].join("\n");

    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-04-07",
    );
  });

  it.each([
    [
      "Clinical History followed by Report Date",
      ["Clinical History:", "Lung cancer.", "Report Date: 2025-04-07"].join(
        "\n",
      ),
    ],
    [
      "History followed by Exam Date",
      ["History:", "Lung cancer.", "Exam Date: 2025-04-07"].join("\n"),
    ],
  ])("keeps explicit current labels after %s", (_label, documentText) => {
    const result = normaliseDocumentDate(null, documentText);

    expect(result).toMatchObject({
      documentDate: "2025-04-07",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
    });
    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-04-07",
    );
  });

  it("uses current Exam Date labels after an English history section", () => {
    const documentText = [
      "Clinical History:",
      "Prior CT chest 2024-12-01",
      "Exam: CT chest",
      "Exam Date: 2025-04-07",
    ].join("\n");

    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-04-07",
    );
  });

  it("keeps explicit Exam labels as current document dates", () => {
    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(
        null,
        "Exam: 2025-04-07 Comparison: prior CT reviewed.",
      ),
      "2025-04-07",
    );
  });

  it("keeps current section dates after prior reference sections", () => {
    const documentText = [
      "Reference:",
      "CT chest 2024-12-01",
      "Findings:",
      "Exam Date: 2025-04-07",
    ].join("\n");

    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-04-07",
    );
  });

  it("selects the first textual date after a report date label", () => {
    const documentText = [
      "Report Date: May 1, 2025",
      "Collection Date: 2025-04-30",
    ].join("\n");

    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-05-01",
    );
  });

  it("does not treat referenced report date labels as current report dates", () => {
    expect(
      __private__.resolveDocumentDate(
        null,
        "Referenced report date: 2024-12-01",
      ),
    ).toBeNull();
  });

  it("rejects model document dates copied from referenced report date labels", () => {
    const result = normaliseDocumentDate(
      "2024-12-01",
      "Referenced report date: 2024-12-01",
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("does not treat report dates under referenced report sections as current dates", () => {
    const result = normaliseDocumentDate(
      null,
      ["Referenced report:", "Report Date: 2024-12-01"].join("\n"),
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("does not treat nested referenced report labels as current report dates", () => {
    const result = normaliseDocumentDate(
      null,
      ["Referenced report:", "Findings:", "Report Date: 2024-12-01"].join("\n"),
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("does not treat current-looking labels deep in referenced reports as current dates", () => {
    const result = normaliseDocumentDate(
      null,
      [
        "Referenced report:",
        "Technique:",
        "Findings:",
        "Report Date: 2024-12-01",
      ].join("\n"),
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("rejects model dates copied from date-only nested referenced reports", () => {
    const result = normaliseDocumentDate(
      "2024-12-01",
      ["Referenced report:", "Technique:", "Findings:", "2024-12-01"].join(
        "\n",
      ),
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("does not infer dates under nested referenced report impressions", () => {
    const result = normaliseDocumentDate(
      "2024-12-01",
      ["Referenced report:", "Impression:", "2024-12-01"].join("\n"),
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("keeps current report dates under ordinary technique and findings sections", () => {
    const documentText = [
      "Technique:",
      "CT chest with contrast.",
      "Findings:",
      "Report Date: 2025-04-07",
    ].join("\n");

    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-04-07",
    );
  });

  it("does not treat report dates deep in short referenced report sections as current dates", () => {
    const result = normaliseDocumentDate(
      null,
      [
        "Referenced report:",
        "Facility: Outside Hospital",
        "Exam: CT chest",
        "Status: final",
        "Report Date: 2024-12-01",
      ].join("\n"),
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("does not infer current document dates from long referenced report sections", () => {
    const documentText = [
      "Referenced report:",
      "Facility: Outside Hospital Main Campus Radiology Department archived report",
      "Accession: A1",
      "Modality: CT",
      "Body part: chest",
      "Contrast: yes",
      "Status: final",
      "Radiologist: Example",
      "Technique: CT chest with intravenous contrast from the prior institution",
      "Findings: Prior outside report excerpt carried forward for comparison",
      "Report Date: 2024-12-01",
    ].join("\n");

    const result = normaliseDocumentDate(null, documentText);

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
    expect(__private__.resolveDocumentDate(null, documentText)).toBeNull();
  });

  it("rejects model document dates copied from long referenced report sections", () => {
    const documentText = [
      "Referenced report:",
      "Facility: Outside Hospital Main Campus Radiology Department archived report",
      "Accession: A1",
      "Modality: CT",
      "Body part: chest",
      "Contrast: yes",
      "Status: final",
      "Radiologist: Example",
      "Technique: CT chest with intravenous contrast from the prior institution",
      "Findings: Prior outside report excerpt carried forward for comparison",
      "Report Date: 2024-12-01",
    ].join("\n");

    const result = normaliseDocumentDate("2024-12-01", documentText);

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("uses current report dates after an explicit current section boundary", () => {
    const documentText = [
      "Referenced report:",
      "Facility: Outside Hospital Main Campus Radiology Department archived report",
      "Accession: A1",
      "Modality: CT",
      "Body part: chest",
      "Contrast: yes",
      "Status: final",
      "Radiologist: Example",
      "Technique: CT chest with intravenous contrast from the prior institution",
      "Findings: Prior outside report excerpt carried forward for comparison",
      "Report Date: 2024-12-01",
      "Current report:",
      "Report Date: 2025-04-07",
    ].join("\n");

    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-04-07",
    );
  });

  it("does not infer document dates from same-line reference headings", () => {
    const result = normaliseDocumentDate(
      null,
      "Reference: CT chest 2024-12-01",
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
    });
  });

  it("ignores specimen labels and uses service dates when no report date exists", () => {
    const documentText = [
      "Specimen Date: 20/07/2025",
      "Service Date: 27/07/2025",
    ].join("\n");

    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-07-27",
    );
  });

  it("ignores prior report labels when a current report date is present", () => {
    const documentText = [
      "Previous report date: 20/07/2025",
      "Date Reported: 27/07/2025",
    ].join("\n");

    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-07-27",
    );
  });

  it("ignores prior Date Reported labels when selecting the current date", () => {
    const documentText = [
      "Prior Date Reported: 20/07/2025",
      "Date Reported: 27/07/2025",
    ].join("\n");

    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-07-27",
    );
  });

  it.each([
    "Finalized: 2025-04-07",
    "Issued: 2025-04-07",
    "Signed: 2025-04-07",
  ])("infers lifecycle document dates from %s", (documentText) => {
    expectDocumentDateProvenance(
      __private__.resolveDocumentDate(null, documentText),
      "2025-04-07",
    );
  });

  it.each([
    "Report was issued 2025-04-07",
    "Signed by radiologist on 2025-04-07",
  ])("does not infer unlabeled lifecycle prose from %s", (documentText) => {
    expect(__private__.resolveDocumentDate(null, documentText)).toBeNull();
  });
});
