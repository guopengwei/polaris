import { describe, expect, it } from "vitest";

import {
  extractClinicalSummaryFromSnapshotMetadata,
  removeClinicalSummaryFromMetadata,
} from "~/lib/services/clinical-summary.server";

describe("clinical summary snapshot metadata", () => {
  it("extracts clinical summaries from versioned snapshot metadata", () => {
    expect(
      extractClinicalSummaryFromSnapshotMetadata({
        snapshotHash: "hash-1",
        promptVersion: 2,
        snapshotMetadata: JSON.stringify({
          schemaVersion: 1,
          dataHash: "hash-1",
          documentIds: ["doc-1"],
          clinicalSummary: {
            text: "Stable disease.",
            language: "en",
            contextHash: "hash-1",
            promptVersion: 2,
            generatedAt: "2026-06-12T00:00:00.000Z",
            model: "gemini-4-hydrogen",
          },
        }),
      }),
    ).toMatchObject({
      text: "Stable disease.",
      contextHash: "hash-1",
      promptVersion: 2,
    });
  });

  it("removes clinical summaries through the snapshot metadata contract", () => {
    const nextMetadata = removeClinicalSummaryFromMetadata(
      JSON.stringify({
        dataHash: "hash-1",
        documentIds: ["doc-1"],
        clinicalSummary: {
          text: "Cached summary.",
          contextHash: "hash-1",
          promptVersion: 2,
          generatedAt: "2026-06-12T00:00:00.000Z",
        },
      }),
    );

    expect(JSON.parse(nextMetadata ?? "{}")).toEqual({
      schemaVersion: 3,
      dataHash: "hash-1",
      documentIds: ["doc-1"],
    });
  });
});
