import { beforeEach, describe, expect, it, vi } from "vitest";

const generate = vi.hoisted(() => vi.fn());
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent: generate };
  },
  ThinkingLevel: { HIGH: "HIGH" },
}));

import { extractStructuredInsights } from "~/lib/documents/structured-extraction";

const source =
  "| Panel | 报告时间 / 参考值 |\n| --- | --- |\n| CBC | 20250916 |\nHemoglobin: 9.8 g/dL";
const payload = {
  documentDate: null,
  entities: { diagnoses: ["Anemia"], treatments: [], medications: [] },
  labResults: [{ name: "Hemoglobin", value: 9.8, unit: "g/dL" }],
  timelineEvents: [{ eventType: "test", title: "CBC report" }],
};
const corrections = [
  {
    section: "labResults",
    index: 0,
    date: "2025-09-16",
    evidenceQuote: "20250916",
  },
  {
    section: "timelineEvents",
    index: 0,
    date: "2025-09-16",
    evidenceQuote: "20250916",
  },
];

function response(value: unknown) {
  return {
    text: JSON.stringify(value),
    candidates: [{ finishReason: "STOP" }],
  };
}
function extract(documentText = source) {
  return extractStructuredInsights({
    apiKey: "test-key",
    documentTitle: "CBC",
    documentText,
  });
}

describe("source-grounded structured date correction", () => {
  beforeEach(() => generate.mockReset());

  it("corrects missing dates without changing clinical facts", async () => {
    generate
      .mockResolvedValueOnce(response(payload))
      .mockResolvedValueOnce(response({ corrections }));
    const result = await extract();
    expect(generate).toHaveBeenCalledTimes(2);
    expect(result.documentDate).toBe("2025-09-16");
    expect(result.labResults[0]).toMatchObject({
      name: "HEMOGLOBIN",
      value: 9.8,
      unit: "g/dL",
      observedAt: "2025-09-16",
    });
    expect(result.timelineEvents[0]).toMatchObject({
      title: "CBC report",
      eventDate: "2025-09-16",
    });
    expect(result.entities.diagnoses).toEqual(["Anemia"]);
    expect(result.dateReview).toEqual({
      omittedLabResultsMissingDate: 0,
      omittedTimelineEventsMissingDate: 0,
    });
  });

  it("does not retry a record that has only an administrative received date", async () => {
    generate.mockResolvedValueOnce(response(payload));
    const result = await extract(
      "Received date: 2025-09-18\nHemoglobin: 9.8 g/dL",
    );
    expect(generate).toHaveBeenCalledTimes(1);
    expect(result.documentDate).toBeNull();
    expect(result.dateReview).toEqual({
      omittedLabResultsMissingDate: 1,
      omittedTimelineEventsMissingDate: 1,
    });
  });

  it("does not retry already supported clinical dates", async () => {
    generate.mockResolvedValueOnce(
      response({
        ...payload,
        labResults: [{ ...payload.labResults[0], date: "2025-09-16" }],
        timelineEvents: [
          { ...payload.timelineEvents[0], eventDate: "2025-09-16" },
        ],
      }),
    );
    const result = await extract();
    expect(generate).toHaveBeenCalledTimes(1);
    expect(result.labResults).toHaveLength(1);
    expect(result.timelineEvents).toHaveLength(1);
  });

  it("preserves an already supported date while correcting another row", async () => {
    generate
      .mockResolvedValueOnce(
        response({
          ...payload,
          labResults: [
            { ...payload.labResults[0], date: "2025-09-16" },
            { name: "Albumin", value: 4.8, unit: "g/dL" },
          ],
          timelineEvents: [],
        }),
      )
      .mockResolvedValueOnce(
        response({
          corrections: [
            {
              section: "labResults",
              index: 0,
              date: "2025-09-17",
              evidenceQuote: "Exam Date: 2025-09-17",
              value: 99,
            },
            {
              section: "labResults",
              index: 1,
              date: "2025-09-16",
              evidenceQuote: "20250916",
              value: 99,
            },
          ],
        }),
      );
    const result = await extract(
      `${source}\nAlbumin: 4.8 g/dL\nExam Date: 2025-09-17`,
    );
    expect(result.labResults).toHaveLength(2);
    expect(result.labResults[0]).toMatchObject({
      value: 9.8,
      observedAt: "2025-09-16",
    });
    expect(result.labResults[1]).toMatchObject({
      value: 4.8,
      observedAt: "2025-09-16",
    });
    expect(result.dateRepair).toEqual({ attempts: 1, appliedCorrections: 1 });
  });

  it.each([
    {
      corrections: corrections.map((c) => ({
        ...c,
        evidenceQuote: "2025-09-16",
      })),
    },
    {
      corrections: corrections.map((c) => ({
        ...c,
        date: "2025-09-18",
        evidenceQuote: "Received date: 2025-09-18",
      })),
    },
    { corrections: corrections.map((c) => ({ ...c, index: 99 })) },
    {
      corrections: [
        {
          section: "entities",
          index: 0,
          date: "2025-09-16",
          evidenceQuote: "20250916",
        },
      ],
    },
  ])("leaves unsupported corrections for review", async (repair) => {
    generate
      .mockResolvedValueOnce(response(payload))
      .mockResolvedValueOnce(response(repair));
    const result = await extract(`${source}\nReceived date: 2025-09-18`);
    expect(generate).toHaveBeenCalledTimes(2);
    expect(result.labResults).toHaveLength(0);
    expect(result.timelineEvents).toHaveLength(0);
    expect(result.dateReview).toEqual({
      omittedLabResultsMissingDate: 1,
      omittedTimelineEventsMissingDate: 1,
    });
  });

  it("keeps manual-review evidence when the correction provider fails", async () => {
    generate
      .mockResolvedValueOnce(response(payload))
      .mockRejectedValueOnce(new Error("provider unavailable"));
    const result = await extract();
    expect(generate).toHaveBeenCalledTimes(2);
    expect(result.dateReview.omittedLabResultsMissingDate).toBe(1);
    expect(result.entities.diagnoses).toEqual(["Anemia"]);
  });
});
