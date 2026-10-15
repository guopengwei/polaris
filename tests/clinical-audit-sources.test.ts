import { loadPinnedTumorBoardSources } from "@workers/molecular-tumor-board/sources";
import type { MolecularTumorBoardPayload } from "@workers/molecular-tumor-board/types";
import { buildDeidentifiedResearchBrief } from "@workers/shared/grounded-evidence";
import { describe, expect, it, vi } from "vitest";
import { buildEvidencePacket } from "~/lib/analysis-report/prompt-contract";
import { sha256Hex } from "~/lib/crypto/hash";

async function pinnedFixture() {
  const source = {
    documentId: "document-a",
    documentInsightId: "insight-a",
    sourceJobId: "job-a",
    title: "Pathology",
    documentType: "pathology",
    uploadedAt: null,
    updatedAt: null,
    extractedText: "Revision A",
  };
  const text = JSON.stringify({
    patientId: "patient-a",
    inputHash: "input-a",
    pathologyReport: source,
    genomicsReport: source,
  });
  const digest = await sha256Hex(text);
  const payload = {
    sourceDocuments: {
      pathologyDocumentId: "document-a",
      genomicsDocumentId: "document-a",
    },
    sourcePackage: {
      key: `molecular-tumor-board/sources/patient-a/${digest}.json`,
      digest,
      inputHash: "input-a",
    },
  } as MolecularTumorBoardPayload;
  return { text, payload };
}

describe("immutable and meaning-preserving clinical sources", () => {
  it("loads revision A on every retry regardless of the later live document", async () => {
    const { text, payload } = await pinnedFixture();
    const r2 = { get: vi.fn(async () => ({ text: async () => text })) };
    const first = await loadPinnedTumorBoardSources(
      r2 as never,
      "patient-a",
      payload,
      "input-a",
    );
    const retry = await loadPinnedTumorBoardSources(
      r2 as never,
      "patient-a",
      payload,
      "input-a",
    );
    expect(first.pathologyReport?.extractedText).toBe("Revision A");
    expect(retry).toEqual(first);
    expect(r2.get).toHaveBeenCalledWith(payload.sourcePackage?.key);
  });
  it("rejects mutated or missing source artifacts instead of loading live documents", async () => {
    const { text, payload } = await pinnedFixture();
    await expect(
      loadPinnedTumorBoardSources(
        {
          get: async () => ({
            text: async () => text.replaceAll("Revision A", "Revision B"),
          }),
        } as never,
        "patient-a",
        payload,
        "input-a",
      ),
    ).rejects.toThrow("MTB_SOURCE_DIGEST_MISMATCH");
    await expect(
      loadPinnedTumorBoardSources(
        { get: async () => null } as never,
        "patient-a",
        payload,
        "input-a",
      ),
    ).rejects.toThrow("MTB_SOURCE_UNAVAILABLE");
    await expect(
      loadPinnedTumorBoardSources(
        { get: vi.fn() } as never,
        "patient-a",
        payload,
        "input-b",
      ),
    ).rejects.toThrow("MTB_SOURCE_UNAVAILABLE");
  });
  it("preserves opposite biomarkers, timing, units, multilingual text and the explicit question", () => {
    const brief = JSON.parse(
      buildDeidentifiedResearchBrief({
        biomarkers: [
          { gene: "EGFR", result: "negative", status: "historical" },
          { gene: "ALK", result: "positive", status: "current" },
        ],
        priorTherapy: "Stopped platinum treatment",
        pdl1: "90%",
        tmb: "30 mut/Mb",
        diagnosis: "無肺腺癌證據",
        researchQuestion: "What evidence addresses KRAS G12D resistance?",
      }),
    );
    expect(brief.facts).toContainEqual({
      path: "$.biomarkers[0].result",
      field: "result",
      value: "negative",
    });
    expect(brief.facts).toContainEqual({
      path: "$.biomarkers[1].result",
      field: "result",
      value: "positive",
    });
    expect(JSON.stringify(brief)).toContain("30 mut/Mb");
    expect(JSON.stringify(brief)).toContain("無肺腺癌證據");
    expect(JSON.stringify(brief)).toContain("KRAS G12D resistance");
  });
  it("fails closed for identifiers embedded in clinical free text", () => {
    expect(() =>
      buildDeidentifiedResearchBrief({
        clinicalText: "MRN 12345678; lung cancer",
      }),
    ).toThrow();
  });
  it("shows omissions within the bounded packet instead of silently clipping", () => {
    const packet = buildEvidencePacket({
      engine: "guideline",
      maxChars: 1000,
      sources: [
        { type: "patient", safeTitle: "Snapshot", content: "x".repeat(2000) },
      ],
    });
    expect(packet.truncated).toBe(true);
    expect(packet.text).toContain("EVIDENCE INCOMPLETE");
    expect(packet.text.length).toBeLessThanOrEqual(1000);
  });
  it("preserves balanced guideline excerpts and structured facts beyond 24k", () => {
    const packet = buildEvidencePacket({
      engine: "guideline",
      maxChars: 90000,
      sources: [
        {
          type: "patient",
          safeTitle: "Snapshot",
          content: `${"x".repeat(24000)} decisive fact`,
        },
        {
          type: "guideline",
          safeTitle: "Reference",
          content: `${"g".repeat(20000)} final section`,
        },
      ],
    });
    expect(packet.truncated).toBe(false);
    expect(packet.text).toContain("decisive fact");
    expect(packet.text).toContain("final section");
  });
});
