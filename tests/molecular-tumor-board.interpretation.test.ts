import {
  resolveCachedMtbInterpretation,
  runMtbInterpretation,
} from "@workers/molecular-tumor-board/interpretation";
import { buildMtbInterpretationPrompt } from "@workers/molecular-tumor-board/prompts";
import { finalizeMtbResult } from "@workers/molecular-tumor-board/result-assembly";
import { describe, expect, it, vi } from "vitest";
import {
  mtbExtraction,
  mtbResultFixture,
  mtbSource,
} from "./fixtures/mtb-result";

describe("MTB interpretation", () => {
  it("constrains interpretation and includes registered alteration IDs", () => {
    const source = {
      documentId: "d",
      documentInsightId: "i",
      sourceJobId: "j",
      title: null,
      documentType: null,
      uploadedAt: null,
      updatedAt: null,
      extractedText: "KRAS G12D",
    };
    const prompt = buildMtbInterpretationPrompt({
      extraction: mtbExtraction,
      language: "en",
      pathologyReport: source,
      genomicsReport: source,
      claims: [],
    });
    for (const constraint of [
      "No trial recommendations",
      "No treatment directives",
      "patient-specific dosing",
      "never convert",
      "unclassified",
      "snv_indel-1",
    ])
      expect(prompt).toContain(constraint);
  });
  it.each(["not JSON", "{}"])(
    "falls back on invalid interpretation: %s",
    async (response) => {
      const interpretation = await runMtbInterpretation({
        prompt: "test",
        generateReport: vi.fn().mockResolvedValue(response),
      });
      expect(interpretation).toBeNull();
      const { result } = finalizeMtbResult({
        extraction: mtbExtraction,
        interpretation,
        language: "en",
        groundingStatus: "partial",
        bundle: null,
        sourceDigest: mtbSource.sourceDigest,
        sourceText: {
          "patient:pathology": "",
          "patient:genomics": "KRAS G12D",
        },
      });
      expect(result.summary.assessmentStatus).toBe("partial");
      expect(result.alterations[0]!.tier.system).toBe("unclassified");
      expect(result.discussionItems.length).toBeGreaterThan(0);
    },
  );
  it("reuses successful and failed cached interpretation only for the same input digest", async () => {
    const r = mtbResultFixture();
    const cached = {
      summary: r.summary,
      alterations: r.alterations.map(({ id, tier, clinicalNotes }) => ({
        id,
        tier,
        clinicalNotes,
      })),
      discussionItems: r.discussionItems,
      limitations: r.limitations,
    };
    const generate = vi.fn().mockResolvedValue(null);
    expect(
      await resolveCachedMtbInterpretation({
        digest: "same",
        cachedDigest: "same",
        cached,
        generate,
      }),
    ).toEqual(cached);
    expect(
      await resolveCachedMtbInterpretation({
        digest: "same",
        cachedDigest: "same",
        cached: null,
        generate,
      }),
    ).toBeNull();
    expect(generate).not.toHaveBeenCalled();
    await resolveCachedMtbInterpretation({
      digest: "changed",
      cachedDigest: "same",
      cached,
      generate,
    });
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("discards unsafe interpretation while retaining extracted facts", () => {
    const r = mtbResultFixture();
    const { result } = finalizeMtbResult({
      extraction: mtbExtraction,
      interpretation: {
        summary: { ...r.summary, plainLanguage: "You should start treatment." },
        alterations: r.alterations,
        discussionItems: r.discussionItems,
        limitations: r.limitations,
      },
      language: "en",
      groundingStatus: "partial",
      bundle: null,
      sourceDigest: mtbSource.sourceDigest,
      sourceText: { "patient:pathology": "", "patient:genomics": "KRAS G12D" },
    });
    expect(result.summary.plainLanguage).not.toContain("should start");
    expect(result.alterations[0]!.gene).toBe("KRAS");
  });
});
