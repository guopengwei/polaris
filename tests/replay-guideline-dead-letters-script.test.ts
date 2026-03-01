import { describe, expect, it } from "vitest";
import {
  buildReplayRequest,
  extractJsonArray,
  parseGuidelineDeadLetters,
} from "../scripts/queue/replay-guideline-dead-letters.mjs";

describe("replay guideline dead-letter script", () => {
  it("extracts JSON payload from wrangler output with prefix lines", () => {
    const raw = [
      "Proxy environment variables detected. We will use your proxy for fetch requests.",
      "[",
      '  {"results":[{"id":"dl-1","payload":"{}"}],"success":true}',
      "]",
    ].join("\n");

    expect(extractJsonArray(raw)).toEqual([
      { results: [{ id: "dl-1", payload: "{}" }], success: true },
    ]);
  });

  it("builds analysis replay request from dead letter payload", () => {
    const records = parseGuidelineDeadLetters([
      {
        id: "dl-1",
        payload: JSON.stringify({
          type: "analysis",
          payload: {
            patientId: "patient-1",
            guidelineId: "Brain Cancer Glioma",
            force: true,
            language: "en",
          },
        }),
      },
    ]);

    const replay = buildReplayRequest(records[0]);
    expect(replay).toEqual({
      deadLetterId: "dl-1",
      type: "analysis",
      endpoint: "/v1/guidelines/jobs/analyze",
      body: {
        patientId: "patient-1",
        guidelineId: "Brain Cancer Glioma",
        force: true,
        language: "en",
      },
    });
  });

  it("builds recommendation replay request from dead letter payload", () => {
    const records = parseGuidelineDeadLetters([
      {
        id: "dl-2",
        payload: JSON.stringify({
          type: "recommendation",
          payload: {
            patientId: "patient-2",
            limit: 4,
            language: "zh",
          },
        }),
      },
    ]);

    const replay = buildReplayRequest(records[0]);
    expect(replay).toEqual({
      deadLetterId: "dl-2",
      type: "recommendation",
      endpoint: "/v1/guidelines/jobs/recommend",
      body: {
        patientId: "patient-2",
        limit: 4,
        language: "zh",
      },
    });
  });
});
