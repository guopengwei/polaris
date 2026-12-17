import { describe, expect, it } from "vitest";

import {
  __private__,
  resolveStructuredDateFallback,
} from "~/lib/documents/structured-extraction";

const SCHEDULING_CURRENT_LABEL_ROW_DATE_CASES = [
  {
    label: "follow-up visit date label",
    documentText: "Follow-up Visit Date: 2025-07-01",
    value: "2025-07-01",
  },
  {
    label: "next scan date label",
    documentText: "Next Scan Date: 2025-07-01",
    value: "2025-07-01",
  },
  {
    label: "scheduled procedure date label",
    documentText: "Scheduled Procedure Date: 2025-07-01",
    value: "2025-07-01",
  },
  {
    label: "upcoming visit date label",
    documentText: "Upcoming Visit Date: 2025-07-01",
    value: "2025-07-01",
  },
  {
    label: "return appointment date label",
    documentText: "Return Appointment Date: 2025-07-01",
    value: "2025-07-01",
  },
] as const;

const PLAIN_ENCOUNTER_ROW_DATE_CASES = [
  {
    label: "visit date label",
    documentText: "Visit Date: 2025-07-01",
    value: "2025-07-01",
  },
  {
    label: "procedure date label",
    documentText: "Procedure Date: 2025-07-01",
    value: "2025-07-01",
  },
] as const;

const HISTORY_CURRENT_LABEL_ROW_DATE_CASES = [
  {
    label: "Clinical History followed by Report Date",
    documentText: [
      "Clinical History:",
      "Lung cancer.",
      "Report Date: 2025-04-07",
    ].join("\n"),
    value: "2025-04-07",
  },
  {
    label: "History followed by Exam Date",
    documentText: ["History:", "Lung cancer.", "Exam Date: 2025-04-07"].join(
      "\n",
    ),
    value: "2025-04-07",
  },
] as const;

const SCHEDULING_TITLE_DATE_CASES = [
  "Follow-up Visit Date 2025-07-01.pdf",
  "Next Scan Date 2025-07-01.pdf",
  "Scheduled Procedure Date 2025-07-01.pdf",
  "Upcoming Visit Date 2025-07-01.pdf",
  "Return Appointment Date 2025-07-01.pdf",
] as const;

const DEMOGRAPHIC_TITLE_DATE_CASES = [
  {
    title: "Patient DOB 1970-01-01.pdf",
    value: "1970-01-01",
  },
  {
    title: "MRN 2025-07-01.pdf",
    value: "2025-07-01",
  },
  {
    title: "Patient ID 2025-07-01.pdf",
    value: "2025-07-01",
  },
] as const;

const SCHEDULING_TITLE_WITHOUT_DATE_LABEL_CASES = [
  {
    title: "Next Scan 2025-07-01.pdf",
    value: "2025-07-01",
  },
  {
    title: "Upcoming Visit 2025-07-01.pdf",
    value: "2025-07-01",
  },
  {
    title: "Scheduled Procedure 2025-07-01.pdf",
    value: "2025-07-01",
  },
  {
    title: "Follow-up CT 2025-07-01.pdf",
    value: "2025-07-01",
  },
] as const;

const BLOCKED_TITLE_DATE_FALLBACK_CASES = [
  ...DEMOGRAPHIC_TITLE_DATE_CASES,
  ...SCHEDULING_TITLE_WITHOUT_DATE_LABEL_CASES,
] as const;

const ADMINISTRATIVE_ROW_DATE_CASES = [
  {
    label: "order date label",
    documentText: "Order Date: 2025-06-01",
    title: "Order Date 2025-06-01 labs.pdf",
    value: "2025-06-01",
  },
  {
    label: "release date label",
    documentText: "Release Date: 2025-06-01",
    title: "Release Date 2025-06-01 report.pdf",
    value: "2025-06-01",
  },
  {
    label: "specimen date label",
    documentText: "Specimen Date: 2025-06-01",
    title: "Specimen Date 2025-06-01 pathology.pdf",
    value: "2025-06-01",
  },
] as const;

const LOCALIZED_SPECIMEN_SAMPLE_ROW_DATE_CASES = [
  {
    label: "simplified specimen date label",
    documentText: "标本日期: 2025年6月1日",
    value: "2025-06-01",
  },
  {
    label: "simplified sampling date label",
    documentText: "采样日期: 2025年6月1日",
    value: "2025-06-01",
  },
  {
    label: "traditional sample collection date label",
    documentText: "樣本採集日期: 2025年6月1日",
    value: "2025-06-01",
  },
  {
    label: "traditional sampling date label",
    documentText: "取樣日期: 2025年6月1日",
    value: "2025-06-01",
  },
] as const;

describe("structured extraction normalization", () => {
  it("marks explicit lab and timeline dates as high-confidence entry dates", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-01-15",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-01-16",
            title: "Lab report finalized",
            description: "CBC report finalized.",
          },
        ],
      },
      { value: "2025-01-20", source: "upload_date" },
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-01-15",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-01-16",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });
  });

  it.each(PLAIN_ENCOUNTER_ROW_DATE_CASES)(
    "keeps plain encounter body dates as high-confidence row dates for $label",
    (testCase) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: testCase.value,
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: testCase.value,
              title: "Clinical encounter",
              description: "Encounter date is explicit in the document body.",
            },
          ],
        },
        { value: "2025-07-05", source: "upload_date" },
        testCase.documentText,
      );

      expect(result.labResults[0]).toMatchObject({
        observedAt: testCase.value,
        observedAtSource: "entry_date",
        observedAtConfidence: "high",
        observedAtNote: null,
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: testCase.value,
        eventDateSource: "entry_date",
        eventDateConfidence: "high",
        eventDateNote: null,
      });
    },
  );

  it.each(HISTORY_CURRENT_LABEL_ROW_DATE_CASES)(
    "keeps body dates after history current labels as high-confidence row dates for $label",
    (testCase) => {
      const result = __private__.normaliseStructuredPayload(
        {
          documentDate: null,
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: testCase.value,
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: testCase.value,
              title: "Current report",
              description:
                "Current report date is explicit in the document body.",
            },
          ],
        },
        { value: "2025-07-05", source: "upload_date" },
        testCase.documentText,
      );

      expect(result).toMatchObject({
        documentDate: testCase.value,
        documentDateSource: "document_date",
        documentDateConfidence: "high",
        documentDateNote: null,
      });
      expect(result.labResults[0]).toMatchObject({
        observedAt: testCase.value,
        observedAtSource: "entry_date",
        observedAtConfidence: "high",
        observedAtNote: null,
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: testCase.value,
        eventDateSource: "entry_date",
        eventDateConfidence: "high",
        eventDateNote: null,
      });
      expect(
        __private__.resolveDocumentDate(null, testCase.documentText),
      ).toEqual({
        value: testCase.value,
        source: "document_date",
        confidence: "high",
        note: null,
      });
    },
  );

  it("keeps rows with upload fallback dates as low-confidence upload dates", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            title: "Lab report uploaded",
            description: "CBC report was uploaded without a report date.",
          },
        ],
      },
      { value: "2025-01-20", source: "upload_date" },
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-01-20",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: expect.stringContaining("upload date"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-01-20",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: expect.stringContaining("upload date"),
    });
  });

  it("formats duplicate-extraction context upload fallback dates as review-needed", () => {
    const context = {
      biomarkerSignatures: [
        {
          name: "CA 19-9",
          date: "2026-03-09",
          dateSource: "upload_date",
          dateConfidence: "low",
        },
        {
          name: "CEA",
          date: "2025-02-17",
          dateSource: "entry_date",
          dateConfidence: "high",
        },
      ],
      timelineSignatures: [
        {
          type: "test",
          date: "2026-03-09",
          dateSource: "upload_date",
          dateConfidence: "low",
          title: "Uploaded lab report",
        },
        {
          type: "scan",
          date: "2025-02-17",
          dateSource: "document_date",
          dateConfidence: "high",
          title: "CT chest",
        },
      ],
    } as unknown as Parameters<typeof __private__.buildContextHeader>[0];

    const header = __private__.buildContextHeader(context);

    expect(header).toContain(
      'test date unknown (stored under upload date 2026-03-09; review needed) "Uploaded lab report"',
    );
    expect(header).toContain(
      "CA 19-9 @ date unknown (stored under upload date 2026-03-09; review needed)",
    );
    expect(header).toContain('scan 2025-02-17 "CT chest"');
    expect(header).toContain("CEA @ 2025-02-17");
    expect(header).not.toContain('test 2026-03-09 "Uploaded lab report"');
    expect(header).not.toContain("CA 19-9 @ 2026-03-09");
  });

  it("keeps rows with title fallback dates as medium-confidence title dates", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            title: "Lab report",
            description: "CBC report without an entry date.",
          },
        ],
      },
      { value: "2025-01-20", source: "title_date" },
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-01-20",
      observedAtSource: "title_date",
      observedAtConfidence: "medium",
      observedAtNote: expect.stringContaining("title"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-01-20",
      eventDateSource: "title_date",
      eventDateConfidence: "medium",
      eventDateNote: expect.stringContaining("title"),
    });
  });

  it("does not promote title-echoed model row dates without body evidence", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "Lab report",
            description: "CBC report with no explicit date in the body.",
          },
        ],
      },
      { value: "2025-04-07", source: "title_date" },
      "Hemoglobin 9.8 g/dL. CBC report impression.",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-07",
      observedAtSource: "title_date",
      observedAtConfidence: "medium",
      observedAtNote: expect.stringContaining("title"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-07",
      eventDateSource: "title_date",
      eventDateConfidence: "medium",
      eventDateNote: expect.stringContaining("title"),
    });
  });

  it("keeps title-matching model row dates high confidence with body evidence", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "Lab report finalized",
            description: "CBC report finalized.",
          },
        ],
      },
      { value: "2025-04-07", source: "title_date" },
      "Report Date: 2025-04-07\nHemoglobin 9.8 g/dL.",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-07",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-07",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });
  });

  it.each(ADMINISTRATIVE_ROW_DATE_CASES)(
    "uses upload fallback instead of $label body evidence for row dates",
    (testCase) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: testCase.value,
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: testCase.value,
              title: "Administrative date row",
              description: "Model copied an administrative date label.",
            },
          ],
        },
        { value: "2025-06-08", source: "upload_date" },
        testCase.documentText,
        "CBC Report.pdf",
      );

      expect(result.labResults[0]).toMatchObject({
        observedAt: "2025-06-08",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: expect.stringContaining("upload date"),
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: "2025-06-08",
        eventDateSource: "upload_date",
        eventDateConfidence: "low",
        eventDateNote: expect.stringContaining("upload date"),
      });
    },
  );

  it.each(LOCALIZED_SPECIMEN_SAMPLE_ROW_DATE_CASES)(
    "uses upload fallback instead of $label body evidence for row dates",
    (testCase) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: testCase.value,
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: testCase.value,
              title: "Localized administrative date row",
              description:
                "Model copied a localized specimen/sample date label.",
            },
          ],
        },
        { value: "2025-06-08", source: "upload_date" },
        testCase.documentText,
        "CBC Report.pdf",
      );

      expect(result.labResults[0]).toMatchObject({
        observedAt: "2025-06-08",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: expect.stringContaining("upload date"),
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: "2025-06-08",
        eventDateSource: "upload_date",
        eventDateConfidence: "low",
        eventDateNote: expect.stringContaining("upload date"),
      });
    },
  );

  it.each(ADMINISTRATIVE_ROW_DATE_CASES)(
    "drops row dates supported only by $label body evidence without fallback",
    (testCase) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: testCase.value,
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: testCase.value,
              title: "Administrative date row",
              description: "Model copied an administrative date label.",
            },
          ],
        },
        undefined,
        testCase.documentText,
        "CBC Report.pdf",
      );

      expect(result.labResults).toEqual([]);
      expect(result.timelineEvents).toEqual([]);
      expect(result.dateReview).toEqual({
        omittedLabResultsMissingDate: 1,
        omittedTimelineEventsMissingDate: 1,
      });
    },
  );

  it.each(LOCALIZED_SPECIMEN_SAMPLE_ROW_DATE_CASES)(
    "drops row dates supported only by $label body evidence without fallback",
    (testCase) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: testCase.value,
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: testCase.value,
              title: "Localized administrative date row",
              description:
                "Model copied a localized specimen/sample date label.",
            },
          ],
        },
        undefined,
        testCase.documentText,
        "CBC Report.pdf",
      );

      expect(result.labResults).toEqual([]);
      expect(result.timelineEvents).toEqual([]);
      expect(result.dateReview).toEqual({
        omittedLabResultsMissingDate: 1,
        omittedTimelineEventsMissingDate: 1,
      });
    },
  );

  it("keeps report date row evidence when comparison starts a later section", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "Lab report finalized",
            description: "CBC report finalized.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "Report Date: 2025-04-07\nComparison: prior CT reviewed.",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-07",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-07",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });
  });

  it("falls back for model-normalized lab row dates backed only by ambiguous numeric body evidence", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "Report Date: 04/07/2025\nHemoglobin 9.8 g/dL.",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-20",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: expect.stringContaining("upload date"),
    });
  });

  it("falls back for model-normalized timeline row dates backed only by ambiguous numeric body evidence", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "Lab report finalized",
            description: "CBC report finalized.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "Report Date: 04/07/2025\nHemoglobin 9.8 g/dL.",
    );

    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-20",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: expect.stringContaining("upload date"),
    });
  });

  it("drops model-normalized lab and timeline row dates backed only by ambiguous numeric body evidence without fallback", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "Lab report finalized",
            description: "CBC report finalized.",
          },
        ],
      },
      undefined,
      "Report Date: 04/07/2025\nHemoglobin 9.8 g/dL.",
    );

    expect(result.labResults).toEqual([]);
    expect(result.timelineEvents).toEqual([]);
    expect(result.dateReview).toEqual({
      omittedLabResultsMissingDate: 1,
      omittedTimelineEventsMissingDate: 1,
    });
  });

  it("falls back for raw ambiguous numeric lab and timeline row dates", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "04/07/2025",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "04/07/2025",
            title: "Lab report finalized",
            description: "CBC report finalized.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "Report Date: 04/07/2025\nHemoglobin 9.8 g/dL.",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-20",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: expect.stringContaining("upload date"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-20",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: expect.stringContaining("upload date"),
    });
  });

  it("drops raw ambiguous numeric lab and timeline row dates without fallback", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "04/07/2025",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "04/07/2025",
            title: "Lab report finalized",
            description: "CBC report finalized.",
          },
        ],
      },
      undefined,
      "Report Date: 04/07/2025\nHemoglobin 9.8 g/dL.",
    );

    expect(result.labResults).toEqual([]);
    expect(result.timelineEvents).toEqual([]);
  });

  it("keeps same-line exam row evidence before later comparison text", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "CBC exam",
            description: "CBC exam documented.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "Exam: 2025-04-07 Comparison: prior CT reviewed.",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-07",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-07",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });
  });

  it("keeps collected row evidence before a lab reference range", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "CBC collected",
            description: "CBC collected for review.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "Collected: 2025-04-07 Reference Range 12.0-16.0 g/dL.",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-07",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-07",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });
  });

  it("keeps unlabeled row dates before lab reference ranges", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "CBC reported",
            description: "CBC row reported with reference range.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "2025-04-07 Reference Range 4.0-10.0",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-07",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-07",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });
  });

  it.each([
    "Reference Interval",
    "Reference Values",
    "Reference Value",
    "Ref Range",
  ])("keeps current lab row dates before lab %s wording", (referenceLabel) => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "CBC collected",
            description: "CBC collected for review.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      `Collected: 2025-04-07 ${referenceLabel} 12.0-16.0 g/dL.`,
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-07",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-07",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });
  });

  it.each([
    "Reference Interval",
    "Reference Values",
    "Reference Value",
    "Ref Range",
  ])(
    "keeps unlabeled current lab row dates before lab %s wording",
    (referenceLabel) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: "2025-04-07",
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: "2025-04-07",
              title: "CBC reported",
              description: "CBC row reported with lab reference wording.",
            },
          ],
        },
        { value: "2025-04-20", source: "upload_date" },
        `2025-04-07 ${referenceLabel} 12.0-16.0 g/dL.`,
      );

      expect(result.labResults[0]).toMatchObject({
        observedAt: "2025-04-07",
        observedAtSource: "entry_date",
        observedAtConfidence: "high",
        observedAtNote: null,
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: "2025-04-07",
        eventDateSource: "entry_date",
        eventDateConfidence: "high",
        eventDateNote: null,
      });
    },
  );

  it("keeps unlabeled current row dates before later comparison sections", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "CBC reported",
            description: "CBC row reported before comparison context.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "2025-04-07 Comparison: prior CT from 2024-12-01",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-07",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-07",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });
  });

  it("prefers a body-inferred document date over a title-echoed model documentDate", () => {
    const documentDate = __private__.resolveDocumentDate(
      "2025-04-07",
      "Collection Date: 2025-04-10\nHemoglobin 9.8 g/dL.",
    );

    expect(documentDate).toEqual({
      value: "2025-04-10",
      source: "document_date",
      confidence: "high",
      note: null,
    });
  });

  it("does not return a title-only model documentDate without body support", () => {
    const documentDate = __private__.resolveDocumentDate(
      "2025-04-07",
      "Hemoglobin 9.8 g/dL. CBC report impression.",
    );

    expect(documentDate).toBeNull();
  });

  it("sets provenance for a body-supported document date", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        documentDate: "2025-04-07",
      },
      { value: "2025-04-20", source: "upload_date" },
      "Report Date: 2025-04-07\nHemoglobin 9.8 g/dL.",
      "CBC Report 2025-04-07.pdf",
    );

    expect(result).toMatchObject({
      documentDate: "2025-04-07",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
    });
  });

  it("keeps title-only document dates null with null provenance", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        documentDate: "2025-04-07",
      },
      { value: "2025-04-07", source: "title_date" },
      "Hemoglobin 9.8 g/dL. CBC report impression.",
      "CBC Report 2025-04-07.pdf",
    );

    expect(result).toMatchObject({
      documentDate: null,
      documentDateSource: null,
      documentDateConfidence: null,
      documentDateNote: null,
    });
  });

  it("falls back to upload date for row dates copied from multi-date titles", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "Lab report",
            description: "CBC report with no explicit date in the body.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "Hemoglobin 9.8 g/dL. CBC report impression.",
      "CBC 2025-04-07 compared with 2025-03-01.pdf",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-20",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: expect.stringContaining("upload date"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-20",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: expect.stringContaining("upload date"),
    });
  });

  it("drops row dates copied from multi-date titles when no fallback exists", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "Lab report",
            description: "CBC report with no explicit date in the body.",
          },
        ],
      },
      undefined,
      "Hemoglobin 9.8 g/dL. CBC report impression.",
      "CBC 2025-04-07 compared with 2025-03-01.pdf",
    );

    expect(result.labResults).toEqual([]);
    expect(result.timelineEvents).toEqual([]);
  });

  it("uses fallback instead of DOB-only body evidence for row dates", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "1970-01-01",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "1970-01-01",
            title: "CBC report",
            description: "CBC report with patient demographics.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "Patient DOB: 1970-01-01\nHemoglobin 9.8 g/dL.",
      "CBC Report.pdf",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-20",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: expect.stringContaining("upload date"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-20",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: expect.stringContaining("upload date"),
    });
  });

  it("uses fallback instead of Chinese DOB-only body evidence for row dates", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "1970-01-01",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "1970-01-01",
            title: "CBC report",
            description: "CBC report with patient demographics.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "出生日期: 1970年1月1日\nHemoglobin 9.8 g/dL.",
      "CBC Report.pdf",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-20",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: expect.stringContaining("upload date"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-20",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: expect.stringContaining("upload date"),
    });
  });

  it.each([
    {
      label: "follow-up scheduled text",
      documentText: "Follow-up scheduled for 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "follow-up field",
      documentText: "Follow-up: 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "follow-up date field",
      documentText: "Follow-up Date: 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "follow-up visit prose",
      documentText: "Follow-up visit on 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "follow-up clinic prose",
      documentText: "follow-up clinic 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "follow up date field",
      documentText: "Follow up Date: 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "scheduled date label",
      documentText: "Scheduled Date: 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "appointment date label",
      documentText: "Appointment Date: 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "accession date label",
      documentText: "Accession Date: 2025-06-01",
      value: "2025-06-01",
    },
    ...SCHEDULING_CURRENT_LABEL_ROW_DATE_CASES,
    {
      label: "Japanese birth date label",
      documentText: "生年月日: 1970年1月1日",
      value: "1970-01-01",
    },
    {
      label: "Korean birth date label",
      documentText: "생년월일: 1970-01-01",
      value: "1970-01-01",
    },
    {
      label: "CJK prior heading",
      documentText: ["既往检查:", "CT chest 2024-12-01"].join("\n"),
      value: "2024-12-01",
    },
    {
      label: "CJK reference heading",
      documentText: ["參考:", "CT chest 2024-12-01"].join("\n"),
      value: "2024-12-01",
    },
    {
      label: "English history heading",
      documentText: ["History:", "CT chest 2024-12-01"].join("\n"),
      value: "2024-12-01",
    },
    {
      label: "English clinical history heading",
      documentText: ["Clinical History:", "CT chest 2024-12-01"].join("\n"),
      value: "2024-12-01",
    },
  ])(
    "uses fallback instead of $label-only body evidence for row dates",
    (testCase) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: testCase.value,
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: testCase.value,
              title: "CBC report",
              description: "CBC report with unrelated date evidence.",
            },
          ],
        },
        { value: "2025-04-20", source: "upload_date" },
        testCase.documentText,
        "CBC Report.pdf",
      );

      expect(result.labResults[0]).toMatchObject({
        observedAt: "2025-04-20",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: expect.stringContaining("upload date"),
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: "2025-04-20",
        eventDateSource: "upload_date",
        eventDateConfidence: "low",
        eventDateNote: expect.stringContaining("upload date"),
      });
    },
  );

  it.each([
    {
      label: "follow-up scheduled text",
      documentText: "Follow-up scheduled for 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "follow-up field",
      documentText: "Follow-up: 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "follow-up date field",
      documentText: "Follow-up Date: 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "follow-up visit prose",
      documentText: "Follow-up visit on 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "follow-up clinic prose",
      documentText: "follow-up clinic 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "follow up date field",
      documentText: "Follow up Date: 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "scheduled date label",
      documentText: "Scheduled Date: 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "appointment date label",
      documentText: "Appointment Date: 2025-06-01",
      value: "2025-06-01",
    },
    {
      label: "accession date label",
      documentText: "Accession Date: 2025-06-01",
      value: "2025-06-01",
    },
    ...SCHEDULING_CURRENT_LABEL_ROW_DATE_CASES,
    {
      label: "Japanese birth date label",
      documentText: "生年月日: 1970年1月1日",
      value: "1970-01-01",
    },
    {
      label: "Korean birth date label",
      documentText: "생년월일: 1970-01-01",
      value: "1970-01-01",
    },
    {
      label: "CJK prior heading",
      documentText: ["既往检查:", "CT chest 2024-12-01"].join("\n"),
      value: "2024-12-01",
    },
    {
      label: "CJK reference heading",
      documentText: ["參考:", "CT chest 2024-12-01"].join("\n"),
      value: "2024-12-01",
    },
    {
      label: "English history heading",
      documentText: ["History:", "CT chest 2024-12-01"].join("\n"),
      value: "2024-12-01",
    },
    {
      label: "English clinical history heading",
      documentText: ["Clinical History:", "CT chest 2024-12-01"].join("\n"),
      value: "2024-12-01",
    },
  ])("drops $label-only row dates without fallback", (testCase) => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: testCase.value,
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: testCase.value,
            title: "CBC report",
            description: "CBC report with unrelated date evidence.",
          },
        ],
      },
      undefined,
      testCase.documentText,
      "CBC Report.pdf",
    );

    expect(result.labResults).toEqual([]);
    expect(result.timelineEvents).toEqual([]);
  });

  it("does not treat prior comparison dates as body support for title echoes", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "Lab report",
            description: "CBC report that references a prior comparison.",
          },
        ],
      },
      { value: "2025-04-07", source: "title_date" },
      "Compared to prior CT from 2025-04-07. Hemoglobin 9.8 g/dL.",
      "CBC Report 2025-04-07.pdf",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-07",
      observedAtSource: "title_date",
      observedAtConfidence: "medium",
      observedAtNote: expect.stringContaining("title"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-07",
      eventDateSource: "title_date",
      eventDateConfidence: "medium",
      eventDateNote: expect.stringContaining("title"),
    });
  });

  it("falls back to upload date for prior-reference row dates without title evidence", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "Referenced prior CT",
            description: "Report references a prior comparison date.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "Compared to prior CT from 2025-04-07. Hemoglobin 9.8 g/dL.",
      "CBC Report.pdf",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-20",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: expect.stringContaining("upload date"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-20",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: expect.stringContaining("upload date"),
    });
  });

  it("drops prior-reference row dates without title evidence or fallback", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "Referenced prior CT",
            description: "Report references a prior comparison date.",
          },
        ],
      },
      undefined,
      "Compared to prior CT from 2025-04-07. Hemoglobin 9.8 g/dL.",
      "CBC Report.pdf",
    );

    expect(result.labResults).toEqual([]);
    expect(result.timelineEvents).toEqual([]);
  });

  it.each([
    "既往检查日期: 2024年12月1日",
    "既往檢查日期: 2024年12月1日",
    "参考日期: 2024年12月1日",
    "參考日期: 2024年12月1日",
  ])(
    "falls back to upload date for Chinese prior/reference row dates in %s",
    (documentText) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: "2024-12-01",
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: "2024-12-01",
              title: "Referenced prior CT",
              description: "Report references a prior date.",
            },
          ],
        },
        { value: "2025-04-20", source: "upload_date" },
        documentText,
        "CBC Report.pdf",
      );

      expect(result.labResults[0]).toMatchObject({
        observedAt: "2025-04-20",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: expect.stringContaining("upload date"),
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: "2025-04-20",
        eventDateSource: "upload_date",
        eventDateConfidence: "low",
        eventDateNote: expect.stringContaining("upload date"),
      });
    },
  );

  it.each([
    "Referenced report date: 2024-12-01",
    "Reference: CT chest 2024-12-01",
    "Reference: 2024-12-01",
    "Reference date: 2024-12-01",
  ])(
    "falls back to upload date for referenced row dates in %s",
    (documentText) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: "2024-12-01",
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: "2024-12-01",
              title: "Referenced prior CT",
              description: "Report references a prior date.",
            },
          ],
        },
        { value: "2025-04-20", source: "upload_date" },
        documentText,
        "CBC Report.pdf",
      );

      expect(result.labResults[0]).toMatchObject({
        observedAt: "2025-04-20",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: expect.stringContaining("upload date"),
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: "2025-04-20",
        eventDateSource: "upload_date",
        eventDateConfidence: "low",
        eventDateNote: expect.stringContaining("upload date"),
      });
    },
  );

  it.each([
    "Referenced report date: 2024-12-01",
    "Reference: CT chest 2024-12-01",
    "Reference: 2024-12-01",
    "Reference date: 2024-12-01",
  ])("drops referenced row dates without fallback in %s", (documentText) => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2024-12-01",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2024-12-01",
            title: "Referenced prior CT",
            description: "Report references a prior date.",
          },
        ],
      },
      undefined,
      documentText,
      "CBC Report.pdf",
    );

    expect(result.labResults).toEqual([]);
    expect(result.timelineEvents).toEqual([]);
  });

  it("falls back to upload date for row dates under nested referenced report sections", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2024-12-01",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2024-12-01",
            title: "Referenced prior CT",
            description: "Report references a prior section date.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      ["Referenced report:", "Findings:", "2024-12-01"].join("\n"),
      "CBC Report.pdf",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-20",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: expect.stringContaining("upload date"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-20",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: expect.stringContaining("upload date"),
    });
  });

  it("falls back to upload date for row dates deep in nested referenced report sections", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2024-12-01",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2024-12-01",
            title: "Referenced prior CT",
            description: "Report references a prior section date.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      [
        "Referenced report:",
        "Technique:",
        "Findings:",
        "Report Date: 2024-12-01",
      ].join("\n"),
      "CBC Report.pdf",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-20",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: expect.stringContaining("upload date"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-20",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: expect.stringContaining("upload date"),
    });
  });

  it.each([
    "History Date: 2024-12-01",
    "Clinical history date: 2024-12-01",
    ["Medical History:", "CT chest 2024-12-01"].join("\n"),
    "history of CT on 2024-12-01",
    "history of MRI from 2024-12-01",
    "2024-12-01 history",
  ])("falls back for history row dates in %s", (documentText) => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2024-12-01",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2024-12-01",
            title: "History date",
            description: "Report references a history date.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      documentText,
      "CBC Report.pdf",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-20",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: expect.stringContaining("upload date"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-20",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: expect.stringContaining("upload date"),
    });
  });

  it.each([
    "History Date: 2024-12-01",
    "Clinical history date: 2024-12-01",
    ["Medical History:", "CT chest 2024-12-01"].join("\n"),
    "history of CT on 2024-12-01",
    "history of MRI from 2024-12-01",
    "2024-12-01 history",
  ])("drops history row dates without fallback in %s", (documentText) => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2024-12-01",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2024-12-01",
            title: "History date",
            description: "Report references a history date.",
          },
        ],
      },
      undefined,
      documentText,
      "CBC Report.pdf",
    );

    expect(result.labResults).toEqual([]);
    expect(result.timelineEvents).toEqual([]);
  });

  it.each(["Comparison", "Reference"])(
    "falls back to upload date for row dates under a multiline %s section",
    (heading) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: "2024-12-01",
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: "2024-12-01",
              title: "Referenced prior CT",
              description: "Report references a prior section date.",
            },
          ],
        },
        { value: "2025-04-20", source: "upload_date" },
        [`${heading}:`, "CT chest 2024-12-01"].join("\n"),
        "CBC Report.pdf",
      );

      expect(result.labResults[0]).toMatchObject({
        observedAt: "2025-04-20",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: expect.stringContaining("upload date"),
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: "2025-04-20",
        eventDateSource: "upload_date",
        eventDateConfidence: "low",
        eventDateNote: expect.stringContaining("upload date"),
      });
    },
  );

  it.each(["Comparison", "Reference"])(
    "drops row dates under a multiline %s section without fallback",
    (heading) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: "2024-12-01",
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: "2024-12-01",
              title: "Referenced prior CT",
              description: "Report references a prior section date.",
            },
          ],
        },
        undefined,
        [`${heading}:`, "CT chest 2024-12-01"].join("\n"),
        "CBC Report.pdf",
      );

      expect(result.labResults).toEqual([]);
      expect(result.timelineEvents).toEqual([]);
    },
  );

  it.each(["comparison", "historical", "prior"])(
    "falls back to upload date for suffix %s row dates",
    (contextWord) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: "2024-12-01",
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: "2024-12-01",
              title: "Referenced prior CT",
              description: "Report references a comparison date.",
            },
          ],
        },
        { value: "2025-04-20", source: "upload_date" },
        `2024-12-01 ${contextWord}. Hemoglobin 9.8 g/dL.`,
        "CBC Report.pdf",
      );

      expect(result.labResults[0]).toMatchObject({
        observedAt: "2025-04-20",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: expect.stringContaining("upload date"),
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: "2025-04-20",
        eventDateSource: "upload_date",
        eventDateConfidence: "low",
        eventDateNote: expect.stringContaining("upload date"),
      });
    },
  );

  it.each(["comparison", "historical", "prior"])(
    "drops suffix %s row dates without fallback",
    (contextWord) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: "2024-12-01",
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: "2024-12-01",
              title: "Referenced prior CT",
              description: "Report references a comparison date.",
            },
          ],
        },
        undefined,
        `2024-12-01 ${contextWord}. Hemoglobin 9.8 g/dL.`,
        "CBC Report.pdf",
      );

      expect(result.labResults).toEqual([]);
      expect(result.timelineEvents).toEqual([]);
    },
  );

  it.each([
    "2024-12-01 (prior CT)",
    "2024-12-01 (comparison)",
    "2024-12-01 [reference]",
  ])(
    "falls back for bracketed prior/reference suffix row dates in %s",
    (documentText) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: "2024-12-01",
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: "2024-12-01",
              title: "Referenced prior CT",
              description: "Report references a comparison date.",
            },
          ],
        },
        { value: "2025-04-20", source: "upload_date" },
        `${documentText}. Hemoglobin 9.8 g/dL.`,
        "CBC Report.pdf",
      );

      expect(result.labResults[0]).toMatchObject({
        observedAt: "2025-04-20",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: expect.stringContaining("upload date"),
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: "2025-04-20",
        eventDateSource: "upload_date",
        eventDateConfidence: "low",
        eventDateNote: expect.stringContaining("upload date"),
      });
    },
  );

  it.each([
    "2024-12-01 (prior CT)",
    "2024-12-01 (comparison)",
    "2024-12-01 [reference]",
  ])(
    "drops bracketed prior/reference suffix row dates without fallback in %s",
    (documentText) => {
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: "2024-12-01",
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: "2024-12-01",
              title: "Referenced prior CT",
              description: "Report references a comparison date.",
            },
          ],
        },
        undefined,
        `${documentText}. Hemoglobin 9.8 g/dL.`,
        "CBC Report.pdf",
      );

      expect(result.labResults).toEqual([]);
      expect(result.timelineEvents).toEqual([]);
    },
  );

  it("keeps current row dates followed by benign parenthetical text", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-04-07",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-04-07",
            title: "CBC collected",
            description: "CBC collected for review.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      "Collected: 2025-04-07 (fasting sample). Hemoglobin 9.8 g/dL.",
      "CBC Report.pdf",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-07",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-07",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });
  });

  it.each([
    "prior CT from 2024-12-01",
    "historical scan 2024-12-01",
    "2024-12-01 comparison",
  ])("does not promote true prior context %s", (documentText) => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2024-12-01",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2024-12-01",
            title: "Referenced prior CT",
            description: "Report references a comparison date.",
          },
        ],
      },
      { value: "2025-04-20", source: "upload_date" },
      documentText,
      "CBC Report.pdf",
    );

    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-04-20",
      observedAtSource: "upload_date",
      observedAtConfidence: "low",
      observedAtNote: expect.stringContaining("upload date"),
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-04-20",
      eventDateSource: "upload_date",
      eventDateConfidence: "low",
      eventDateNote: expect.stringContaining("upload date"),
    });
  });

  it("uses Asian body dates as body evidence for rows and documentDate", () => {
    const bodyText = "報告日期: 2025年01月15日\nHemoglobin 9.8 g/dL.";
    const result = __private__.normaliseStructuredPayload(
      {
        documentDate: "2025-01-15",
        labResults: [
          {
            name: "Hemoglobin",
            value: 9.8,
            unit: "g/dL",
            referenceMin: 12,
            referenceMax: 16,
            date: "2025-01-15",
          },
        ],
        timelineEvents: [
          {
            eventType: "test",
            eventDate: "2025-01-15",
            title: "CBC report finalized",
            description: "CBC report finalized.",
          },
        ],
      },
      { value: "2025-01-20", source: "upload_date" },
      bodyText,
    );
    const documentDate = __private__.resolveDocumentDate(
      "2025-01-15",
      bodyText,
    );

    expect(result).toMatchObject({
      documentDate: "2025-01-15",
      documentDateSource: "document_date",
      documentDateConfidence: "high",
      documentDateNote: null,
    });
    expect(result.labResults[0]).toMatchObject({
      observedAt: "2025-01-15",
      observedAtSource: "entry_date",
      observedAtConfidence: "high",
      observedAtNote: null,
    });
    expect(result.timelineEvents[0]).toMatchObject({
      eventDate: "2025-01-15",
      eventDateSource: "entry_date",
      eventDateConfidence: "high",
      eventDateNote: null,
    });
    expect(documentDate).toEqual({
      value: "2025-01-15",
      source: "document_date",
      confidence: "high",
      note: null,
    });
  });

  it("prefers a clear Asian title date over upload fallback metadata", () => {
    const fallback = resolveStructuredDateFallback({
      documentTitle: "報告 2025年01月15日.pdf",
      uploadDate: new Date("2025-04-20T09:30:00Z"),
    });

    expect(fallback).toEqual({
      value: "2025-01-15",
      source: "title_date",
    });
  });

  it("uses upload fallback for ambiguous single numeric title dates", () => {
    const fallback = resolveStructuredDateFallback({
      documentTitle: "Lab 05/06/2025.pdf",
      uploadDate: "2025-05-10",
    });

    expect(fallback).toEqual({
      value: "2025-05-10",
      source: "upload_date",
    });
  });

  it("does not fallback when only an ambiguous numeric title date exists", () => {
    const fallback = resolveStructuredDateFallback({
      documentTitle: "Lab 05/06/2025.pdf",
    });

    expect(fallback).toBeNull();
  });

  it.each(SCHEDULING_TITLE_DATE_CASES)(
    "uses upload fallback for scheduling title dates in %s",
    (title) => {
      const fallback = resolveStructuredDateFallback({
        documentTitle: title,
        uploadDate: "2025-07-05",
      });

      expect(fallback).toEqual({
        value: "2025-07-05",
        source: "upload_date",
      });
    },
  );

  it.each(SCHEDULING_TITLE_DATE_CASES)(
    "does not fallback for scheduling title dates without upload fallback in %s",
    (title) => {
      const fallback = resolveStructuredDateFallback({
        documentTitle: title,
      });

      expect(fallback).toBeNull();
    },
  );

  it.each(DEMOGRAPHIC_TITLE_DATE_CASES)(
    "uses upload fallback for demographic title dates in $title",
    (testCase) => {
      const fallback = resolveStructuredDateFallback({
        documentTitle: testCase.title,
        uploadDate: "2025-07-05",
      });

      expect(fallback).toEqual({
        value: "2025-07-05",
        source: "upload_date",
      });
    },
  );

  it.each(DEMOGRAPHIC_TITLE_DATE_CASES)(
    "does not fallback for demographic title dates without upload fallback in $title",
    (testCase) => {
      const fallback = resolveStructuredDateFallback({
        documentTitle: testCase.title,
      });

      expect(fallback).toBeNull();
    },
  );

  it.each(SCHEDULING_TITLE_WITHOUT_DATE_LABEL_CASES)(
    "uses upload fallback for scheduling title dates without Date in $title",
    (testCase) => {
      const fallback = resolveStructuredDateFallback({
        documentTitle: testCase.title,
        uploadDate: "2025-07-05",
      });

      expect(fallback).toEqual({
        value: "2025-07-05",
        source: "upload_date",
      });
    },
  );

  it.each(SCHEDULING_TITLE_WITHOUT_DATE_LABEL_CASES)(
    "does not fallback for scheduling title dates without Date or upload fallback in $title",
    (testCase) => {
      const fallback = resolveStructuredDateFallback({
        documentTitle: testCase.title,
      });

      expect(fallback).toBeNull();
    },
  );

  it.each(BLOCKED_TITLE_DATE_FALLBACK_CASES)(
    "uses upload fallback for rows that copied blocked title dates in $title",
    (testCase) => {
      const fallback = resolveStructuredDateFallback({
        documentTitle: testCase.title,
        uploadDate: "2025-07-05",
      });
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: testCase.value,
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: testCase.value,
              title: "Blocked title row",
              description: "Model copied a non-clinical title date.",
            },
          ],
        },
        fallback,
        "Hemoglobin 9.8 g/dL.",
        testCase.title,
      );

      expect(fallback).toEqual({
        value: "2025-07-05",
        source: "upload_date",
      });
      expect(result.labResults[0]).toMatchObject({
        observedAt: "2025-07-05",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: expect.stringContaining("upload date"),
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: "2025-07-05",
        eventDateSource: "upload_date",
        eventDateConfidence: "low",
        eventDateNote: expect.stringContaining("upload date"),
      });
    },
  );

  it.each(BLOCKED_TITLE_DATE_FALLBACK_CASES)(
    "omits rows that copied blocked title dates without upload fallback in $title",
    (testCase) => {
      const fallback = resolveStructuredDateFallback({
        documentTitle: testCase.title,
      });
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: testCase.value,
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: testCase.value,
              title: "Blocked title row",
              description: "Model copied a non-clinical title date.",
            },
          ],
        },
        fallback,
        "Hemoglobin 9.8 g/dL.",
        testCase.title,
      );

      expect(fallback).toBeNull();
      expect(result.labResults).toEqual([]);
      expect(result.timelineEvents).toEqual([]);
      expect(result.dateReview).toEqual({
        omittedLabResultsMissingDate: 1,
        omittedTimelineEventsMissingDate: 1,
      });
    },
  );

  it.each(ADMINISTRATIVE_ROW_DATE_CASES)(
    "uses upload fallback for administrative title dates in $title",
    (testCase) => {
      const fallback = resolveStructuredDateFallback({
        documentTitle: testCase.title,
        uploadDate: "2025-06-08",
      });
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: testCase.value,
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: testCase.value,
              title: "Administrative title row",
              description: "Model copied an administrative title date.",
            },
          ],
        },
        fallback,
        "Hemoglobin 9.8 g/dL.",
        testCase.title,
      );

      expect(fallback).toEqual({
        value: "2025-06-08",
        source: "upload_date",
      });
      expect(result.labResults[0]).toMatchObject({
        observedAt: "2025-06-08",
        observedAtSource: "upload_date",
        observedAtConfidence: "low",
        observedAtNote: expect.stringContaining("upload date"),
      });
      expect(result.timelineEvents[0]).toMatchObject({
        eventDate: "2025-06-08",
        eventDateSource: "upload_date",
        eventDateConfidence: "low",
        eventDateNote: expect.stringContaining("upload date"),
      });
    },
  );

  it.each(ADMINISTRATIVE_ROW_DATE_CASES)(
    "does not fallback for administrative title dates without upload fallback in $title",
    (testCase) => {
      const fallback = resolveStructuredDateFallback({
        documentTitle: testCase.title,
      });
      const result = __private__.normaliseStructuredPayload(
        {
          labResults: [
            {
              name: "Hemoglobin",
              value: 9.8,
              unit: "g/dL",
              referenceMin: 12,
              referenceMax: 16,
              date: testCase.value,
            },
          ],
          timelineEvents: [
            {
              eventType: "test",
              eventDate: testCase.value,
              title: "Administrative title row",
              description: "Model copied an administrative title date.",
            },
          ],
        },
        fallback,
        "Hemoglobin 9.8 g/dL.",
        testCase.title,
      );

      expect(fallback).toBeNull();
      expect(result.labResults).toEqual([]);
      expect(result.timelineEvents).toEqual([]);
      expect(result.dateReview).toEqual({
        omittedLabResultsMissingDate: 1,
        omittedTimelineEventsMissingDate: 1,
      });
    },
  );

  it.each([
    "Prior CT 2024-12-01.pdf",
    "Comparison scan 2024-12-01.pdf",
    "Referenced report 2024-12-01.pdf",
    "Referenced report date 2024-12-01.pdf",
    "History 2024-12-01.pdf",
    "Clinical history CT 2024-12-01.pdf",
    "Reference CT 2024-12-01.pdf",
    "Reference 2024-12-01 CT.pdf",
    "Reference date 2024-12-01.pdf",
    "Prior_CT_2024-12-01.pdf",
    "Comparison_scan_2024-12-01.pdf",
    "Referenced_report_2024-12-01.pdf",
    "History_CT_2024-12-01.pdf",
    "Reference_date_2024-12-01.pdf",
    "Prior_CT_15_01_2025.pdf",
    "Referenced_report_15_01_2025.pdf",
    "Reference_date_15_01_2025.pdf",
    "CT_2024-12-01_prior.pdf",
    "CT_2024-12-01_reference.pdf",
    "CT_2024-12-01_history.pdf",
    "CT_15_01_2025_prior.pdf",
    "CT_15_01_2025_reference.pdf",
    "CT_15_01_2025_history.pdf",
  ])("uses upload fallback for prior-reference title dates in %s", (title) => {
    const fallback = resolveStructuredDateFallback({
      documentTitle: title,
      uploadDate: "2025-04-20",
    });

    expect(fallback).toEqual({
      value: "2025-04-20",
      source: "upload_date",
    });
  });

  it.each([
    "Prior CT 2024-12-01.pdf",
    "Comparison scan 2024-12-01.pdf",
    "Referenced report 2024-12-01.pdf",
    "Referenced report date 2024-12-01.pdf",
    "History 2024-12-01.pdf",
    "Clinical history CT 2024-12-01.pdf",
    "Reference CT 2024-12-01.pdf",
    "Reference 2024-12-01 CT.pdf",
    "Reference date 2024-12-01.pdf",
    "Prior_CT_2024-12-01.pdf",
    "Comparison_scan_2024-12-01.pdf",
    "Referenced_report_2024-12-01.pdf",
    "History_CT_2024-12-01.pdf",
    "Reference_date_2024-12-01.pdf",
    "Prior_CT_15_01_2025.pdf",
    "Referenced_report_15_01_2025.pdf",
    "Reference_date_15_01_2025.pdf",
    "CT_2024-12-01_prior.pdf",
    "CT_2024-12-01_reference.pdf",
    "CT_2024-12-01_history.pdf",
    "CT_15_01_2025_prior.pdf",
    "CT_15_01_2025_reference.pdf",
    "CT_15_01_2025_history.pdf",
  ])("does not fallback for prior-reference title dates in %s", (title) => {
    const fallback = resolveStructuredDateFallback({
      documentTitle: title,
    });

    expect(fallback).toBeNull();
  });

  it.each([
    ["CT scan 2025-04-07.pdf", "2025-04-07"],
    ["Lab Results 2025-04-07.pdf", "2025-04-07"],
    ["CBC_2025-04-07.pdf", "2025-04-07"],
    ["CBC_2025_04_07.pdf", "2025-04-07"],
    ["Lab_15-Jan-2025.pdf", "2025-01-15"],
    ["Lab_15_01_2025.pdf", "2025-01-15"],
    ["Lab_May 6, 2025.pdf", "2025-05-06"],
    ["報告 2025年04月07日.pdf", "2025-04-07"],
    ["Visit Date 2025-07-01.pdf", "2025-07-01"],
    ["Procedure Date 2025-07-01.pdf", "2025-07-01"],
  ])("preserves clear current title dates in %s", (title, expected) => {
    const fallback = resolveStructuredDateFallback({
      documentTitle: title,
      uploadDate: "2025-04-20",
    });

    expect(fallback).toEqual({
      value: expected,
      source: "title_date",
    });
  });

  it("rejects ambiguous trailing-year underscore title dates", () => {
    const fallback = resolveStructuredDateFallback({
      documentTitle: "Lab_05_06_2025.pdf",
      uploadDate: "2025-05-10",
    });

    expect(fallback).toEqual({
      value: "2025-05-10",
      source: "upload_date",
    });
  });

  it("prefers a clear title date over upload fallback metadata", () => {
    const fallback = resolveStructuredDateFallback({
      documentTitle: "Lab Results 2025-04-07.pdf",
      uploadDate: new Date("2025-04-20T09:30:00Z"),
    });

    expect(fallback).toEqual({
      value: "2025-04-07",
      source: "title_date",
    });
  });

  it("prefers a clear ISO title date over upload fallback metadata", () => {
    const fallback = resolveStructuredDateFallback({
      documentTitle: "Lab 2025-05-06.pdf",
      uploadDate: "2025-05-10",
    });

    expect(fallback).toEqual({
      value: "2025-05-06",
      source: "title_date",
    });
  });

  it("prefers a clear Asian title date over upload fallback metadata", () => {
    const fallback = resolveStructuredDateFallback({
      documentTitle: "報告 2025年05月06日.pdf",
      uploadDate: "2025-05-10",
    });

    expect(fallback).toEqual({
      value: "2025-05-06",
      source: "title_date",
    });
  });

  it("prefers a clear month-name title date over upload fallback metadata", () => {
    const fallback = resolveStructuredDateFallback({
      documentTitle: "Lab May 6, 2025.pdf",
      uploadDate: "2025-05-10",
    });

    expect(fallback).toEqual({
      value: "2025-05-06",
      source: "title_date",
    });
  });

  it("uses upload fallback when the title has no clear date", () => {
    const fallback = resolveStructuredDateFallback({
      documentTitle: "Lab Results",
      uploadDate: new Date("2025-04-20T09:30:00Z"),
    });

    expect(fallback).toEqual({
      value: "2025-04-20",
      source: "upload_date",
    });
  });

  it("drops undated lab and timeline rows when no fallback date is available", () => {
    const result = __private__.normaliseStructuredPayload({
      labResults: [
        {
          name: "Hemoglobin",
          value: 9.8,
          unit: "g/dL",
          referenceMin: 12,
          referenceMax: 16,
        },
      ],
      timelineEvents: [
        {
          eventType: "test",
          title: "Lab report",
          description: "CBC report without an entry date.",
        },
      ],
    });

    expect(result.labResults).toEqual([]);
    expect(result.timelineEvents).toEqual([]);
    expect(result.dateReview).toEqual({
      omittedLabResultsMissingDate: 1,
      omittedTimelineEventsMissingDate: 1,
    });
  });

  it("starts date review counters at zero for empty structured payloads", () => {
    const result = __private__.normaliseStructuredPayload({});

    expect(result.dateReview).toEqual({
      omittedLabResultsMissingDate: 0,
      omittedTimelineEventsMissingDate: 0,
    });
  });

  it("counts only otherwise valid omitted rows missing dates", () => {
    const result = __private__.normaliseStructuredPayload({
      labResults: [
        {
          name: "Hemoglobin",
          value: 9.8,
          unit: "g/dL",
          referenceMin: 12,
          referenceMax: 16,
        },
        {
          value: 9.8,
          unit: "g/dL",
          referenceMin: 12,
          referenceMax: 16,
        },
        {
          name: "Hemoglobin",
          unit: "g/dL",
        },
        {
          name: "Vitamin D",
          value: 80,
          unit: "nmol/L",
          referenceMin: 50,
          referenceMax: 250,
        },
      ],
      timelineEvents: [
        {
          eventType: "test",
          title: "Undated report",
          description: "Valid timeline entry missing an explicit date.",
        },
        {
          eventType: "test",
          description: "Missing title and date.",
        },
      ],
    });

    expect(result.labResults).toEqual([]);
    expect(result.timelineEvents).toEqual([]);
    expect(result.dateReview).toEqual({
      omittedLabResultsMissingDate: 1,
      omittedTimelineEventsMissingDate: 1,
    });
  });

  it("does not tell the model to use upload metadata as a clinical date", () => {
    const prompt = __private__.buildStructuredPrompt(
      "CBC upload 2025-01-20",
      "Hemoglobin 9.8 g/dL",
    );

    expect(prompt).not.toContain(
      "use the fallback date from the document title or upload metadata",
    );
    expect(prompt).toContain("leave the row date fields absent");
    expect(prompt).toContain("Never use upload time");
  });

  it("uses Report Date in clinical implications only for explicit body dates", () => {
    const prompt = __private__.buildStructuredPrompt(
      "CBC Report 2025-04-07.pdf",
      "Hemoglobin 9.8 g/dL",
    );

    expect(prompt).not.toContain(
      'starts with "**Report Date:**" when a date is known',
    );
    expect(prompt).toContain(
      'starts with "**Report Date:**" only when an explicit report/body date appears in the document body',
    );
    expect(prompt).toContain(
      "If the only available date is from the title/filename, describe it as approximate metadata or omit the date line",
    );
  });

  it("normalizes valid documentDate values", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        documentDate: "2025-01-15",
      },
      undefined,
      "Report Date: 2025-01-15",
    );

    expect(result.documentDate).toBe("2025-01-15");
    expect(result.documentDateSource).toBe("document_date");
    expect(result.documentDateConfidence).toBe("high");
    expect(result.documentDateNote).toBeNull();
  });

  it("normalizes international date formats (DD-MM-YYYY)", () => {
    // The system now supports international formats
    const result = __private__.normaliseStructuredPayload(
      {
        documentDate: "15-01-2025", // European format
      },
      undefined,
      "Report Date: 15-01-2025",
    );

    expect(result.documentDate).toBe("2025-01-15");
    expect(result.documentDateSource).toBe("document_date");
    expect(result.documentDateConfidence).toBe("high");
    expect(result.documentDateNote).toBeNull();
  });

  it("keeps qualitative biomarker results when the model returns them in `value`", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        biomarkers: [
          {
            name: "KRAS",
            value: "No somatic mutation detected (wild-type)",
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.biomarkers).toEqual([
      {
        type: "qualitative",
        name: "KRAS",
        value: "No somatic mutation detected (wild-type)",
        observedAt: "2025-01-15",
        observedAtSource: "entry_date",
        observedAtConfidence: "high",
        observedAtNote: null,
        category: "cancer_biomarker",
        relevanceReasons: ["oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });

  it("treats percent/plus qualitative values as qualitative even if they start numeric", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        biomarkers: [
          {
            name: "PD-L1",
            value: "10%",
            date: "2025-01-15",
          },
          {
            name: "HER2",
            value: "2+",
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.biomarkers).toEqual([
      {
        type: "qualitative",
        name: "PD L1",
        value: "10%",
        observedAt: "2025-01-15",
        observedAtSource: "entry_date",
        observedAtConfidence: "high",
        observedAtNote: null,
        category: "cancer_biomarker",
        relevanceReasons: ["oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
      {
        type: "qualitative",
        name: "HER2",
        value: "2+",
        observedAt: "2025-01-15",
        observedAtSource: "entry_date",
        observedAtConfidence: "high",
        observedAtNote: null,
        category: "cancer_biomarker",
        relevanceReasons: ["oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });

  it("parses numeric values when the value is a strict number string", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        biomarkers: [
          {
            name: "CA 19-9",
            value: "45.2",
            unit: "U/mL",
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.biomarkers).toEqual([
      {
        type: "numeric",
        name: "CA 19-9",
        value: 45.2,
        unit: "U/mL",
        observedAt: "2025-01-15",
        observedAtSource: "entry_date",
        observedAtConfidence: "high",
        observedAtNote: null,
        referenceMin: undefined,
        referenceMax: undefined,
        category: "cancer_biomarker",
        relevanceReasons: ["oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });

  it("parses localized numeric values and source ranges strictly", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: "14,2",
            unit: "g/dL",
            referenceMin: "12,0",
            referenceMax: "16,0",
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
      null,
      null,
      "de",
    );

    expect(result.labResults[0]).toMatchObject({
      type: "numeric",
      value: 14.2,
      unit: "g/dL",
      referenceMin: 12,
      referenceMax: 16,
    });
  });

  it("drops numeric values with partial parses or missing units", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "CA 19-9",
            value: "45mg",
            unit: "U/mL",
            date: "2025-01-15",
          },
          {
            name: "CA 125",
            value: 45,
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults).toEqual([]);
  });

  it("preserves an explicit source abnormal flag", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "CA 19-9",
            value: 20,
            unit: "U/mL",
            abnormalFlag: true,
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults[0]).toMatchObject({
      type: "numeric",
      abnormalFlag: true,
      relevanceReasons: ["source_flagged", "oncology_relevant"],
    });
  });

  it("normalizes labResults payloads with category and relevance reasons", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "ALT",
            value: 88,
            unit: "U/L",
            referenceMin: 7,
            referenceMax: 56,
            date: "2025-01-15",
            category: "liver_nutrition",
            relevanceReasons: ["outside_range", "cancer_care_monitoring"],
            sourcePanel: "Comprehensive metabolic panel",
            clinicalNote: "High on report",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults).toEqual([
      {
        type: "numeric",
        name: "ALT",
        value: 88,
        unit: "U/L",
        observedAt: "2025-01-15",
        observedAtSource: "entry_date",
        observedAtConfidence: "high",
        observedAtNote: null,
        referenceMin: 7,
        referenceMax: 56,
        category: "liver_nutrition",
        relevanceReasons: ["outside_range", "cancer_care_monitoring"],
        sourcePanel: "Comprehensive metabolic panel",
        clinicalNote: "High on report",
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });

  it("accepts legacy biomarkers payloads during the transition", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        biomarkers: [
          {
            name: "KRAS",
            qualitativeValue: "No somatic mutation detected (wild-type)",
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults).toEqual([
      {
        type: "qualitative",
        name: "KRAS",
        value: "No somatic mutation detected (wild-type)",
        observedAt: "2025-01-15",
        observedAtSource: "entry_date",
        observedAtConfidence: "high",
        observedAtNote: null,
        category: "cancer_biomarker",
        relevanceReasons: ["oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });

  it("drops normal routine labs that do not pass the relevance gate", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Vitamin D",
            value: 80,
            unit: "nmol/L",
            referenceMin: 50,
            referenceMax: 250,
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults).toEqual([]);
  });

  it("keeps normal cancer-care monitoring labs", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        labResults: [
          {
            name: "Hemoglobin",
            value: 142,
            unit: "g/L",
            referenceMin: 130,
            referenceMax: 170,
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.labResults[0]).toMatchObject({
      type: "numeric",
      name: "HEMOGLOBIN",
      category: "blood_counts",
      relevanceReasons: ["cancer_care_monitoring"],
    });
  });

  it("retains microbiology culture findings with their source occurrence", () => {
    const result = __private__.normaliseStructuredPayload(
      {
        biomarkers: [
          {
            name: "Aerobic culture",
            value: "Negative",
            date: "2025-01-15",
          },
          {
            name: "KRAS",
            value: "No somatic mutation detected (wild-type)",
            date: "2025-01-15",
          },
        ],
      },
      "2025-01-20",
    );

    expect(result.biomarkers).toMatchObject([
      {
        type: "qualitative",
        name: "AEROBIC CULTURE",
        value: "Negative",
        observedAt: "2025-01-15",
        category: "other_relevant",
        relevanceReasons: ["cancer_care_monitoring"],
      },
      {
        type: "qualitative",
        name: "KRAS",
        value: "No somatic mutation detected (wild-type)",
        observedAt: "2025-01-15",
        observedAtSource: "entry_date",
        observedAtConfidence: "high",
        observedAtNote: null,
        category: "cancer_biomarker",
        relevanceReasons: ["oncology_relevant"],
        sourcePanel: null,
        clinicalNote: null,
      },
    ]);
    expect(result.biomarkers).toEqual(result.labResults);
  });
});
