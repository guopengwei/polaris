import { describe, expect, it } from "vitest";

import { cleanMolecularTumorBoardReportMarkdown } from "~/lib/services/molecular-tumor-board-report-cleanup";

describe("cleanMolecularTumorBoardReportMarkdown", () => {
  it("rewrites cite blocks and rebuilds references in citation order", () => {
    const input = [
      "# Report",
      "",
      "A claim [cite: 1]. Another claim [cite: 2, 3].",
      "",
      "## 8. References",
      "1. Ref A. https://a.test [cite: 3]",
      "2. Ref B. https://b.test [cite: 1]",
      "3. Ref C. https://c.test [cite: 2]",
      "",
      "**Sources:**",
      "1. [a](https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc)",
      "2. [b](https://vertexaisearch.cloud.google.com/grounding-api-redirect/def)",
      "3. [c](https://vertexaisearch.cloud.google.com/grounding-api-redirect/ghi)",
      "",
    ].join("\n");

    const expected = [
      "# Report",
      "",
      "A claim [1]. Another claim [2, 3].",
      "",
      "## 8. References",
      "",
      "1. Ref B. https://b.test",
      "2. Ref C. https://c.test",
      "3. Ref A. https://a.test",
      "",
    ].join("\n");

    expect(cleanMolecularTumorBoardReportMarkdown(input)).toBe(expected);
  });

  it("removes a trailing Sources block even without cite blocks", () => {
    const input = [
      "# Report",
      "",
      "Text [1].",
      "",
      "## 8. References",
      "1. Ref. https://example.test",
      "",
      "**Sources:**",
      "1. [example](https://vertexaisearch.cloud.google.com/grounding-api-redirect/xyz)",
      "",
    ].join("\n");

    const expected = [
      "# Report",
      "",
      "Text [1].",
      "",
      "## 8. References",
      "1. Ref. https://example.test",
      "",
    ].join("\n");

    expect(cleanMolecularTumorBoardReportMarkdown(input)).toBe(expected);
  });
});
