import { describe, expect, it } from "vitest";

import {
  buildCitationDirectory,
  buildRoundScopedSourceId,
} from "../workers/deep-search/index";

describe("deep search citations", () => {
  it("scopes source IDs per round to avoid cross-round citation mismatches", () => {
    const directory = buildCitationDirectory([
      {
        roundNumber: 1,
        intent: "broad",
        queryUsed: "q1",
        summary: "round 1 summary",
        keyFindings: [],
        recommendations: [],
        sources: [
          {
            id: "s1",
            title: "Source A",
            url: "https://example.com/a",
          },
        ],
        rawResponse: null,
      },
      {
        roundNumber: 2,
        intent: "deep_dive",
        queryUsed: "q2",
        summary: "round 2 summary",
        keyFindings: [],
        recommendations: [],
        sources: [
          {
            id: "s1",
            title: "Source B",
            url: "https://example.com/b",
          },
        ],
        rawResponse: null,
      },
    ]);

    expect(directory.sourceIdToKey.get(buildRoundScopedSourceId(1, "s1"))).toBe(
      "[1]",
    );
    expect(directory.sourceIdToKey.get(buildRoundScopedSourceId(2, "s1"))).toBe(
      "[2]",
    );
  });

  it("deduplicates identical sources across rounds while keeping round-scoped source keys", () => {
    const directory = buildCitationDirectory([
      {
        roundNumber: 1,
        intent: "broad",
        queryUsed: "q1",
        summary: "round 1 summary",
        keyFindings: [],
        recommendations: [],
        sources: [
          {
            id: "s1",
            title: "Same Source",
            url: "https://example.com/same",
          },
        ],
        rawResponse: null,
      },
      {
        roundNumber: 2,
        intent: "deep_dive",
        queryUsed: "q2",
        summary: "round 2 summary",
        keyFindings: [],
        recommendations: [],
        sources: [
          {
            id: "s1",
            title: "Same Source (duplicate title)",
            url: "https://example.com/same",
          },
        ],
        rawResponse: null,
      },
    ]);

    const round1Key = directory.sourceIdToKey.get(
      buildRoundScopedSourceId(1, "s1"),
    );
    const round2Key = directory.sourceIdToKey.get(
      buildRoundScopedSourceId(2, "s1"),
    );

    expect(round1Key).toBe("[1]");
    expect(round2Key).toBe("[1]");
    expect(directory.citations).toHaveLength(1);
  });
});
