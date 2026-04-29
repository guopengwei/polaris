import { describe, expect, it } from "vitest";
import {
  assertKnownLlmJobPhase,
  getLlmJobDefinition,
  isKnownLlmJobWorker,
  LLM_JOB_WORKERS,
} from "~/lib/llm-jobs/definitions";

describe("LLM job definitions", () => {
  it("declares every LLM-backed workflow worker", () => {
    expect(LLM_JOB_WORKERS).toEqual([
      "ai",
      "document",
      "deep-search",
      "molecular-tumor-board",
      "guideline",
      "second-opinion",
      "trial-matcher",
      "pro-reports",
    ]);
  });

  it("describes document and deep search phases", () => {
    expect(getLlmJobDefinition("document")?.jobTypes.ingest).toEqual(
      expect.objectContaining({
        phases: expect.arrayContaining([
          "content_ingestion",
          "gemini_extraction",
          "structured_extraction",
          "entity_persistence",
        ]),
      }),
    );
    expect(getLlmJobDefinition("deep-search")?.jobTypes["deep-search"]).toEqual(
      expect.objectContaining({
        phases: expect.arrayContaining([
          "research_round_1",
          "research_round_2",
          "research_round_3",
          "finalizing",
        ]),
      }),
    );
  });

  it("keeps PDF artifact lifecycle out of LLM job phases", () => {
    for (const worker of LLM_JOB_WORKERS) {
      const definition = getLlmJobDefinition(worker);
      expect(definition).not.toBeNull();

      for (const jobType of Object.values(definition?.jobTypes ?? {})) {
        expect(jobType.phases).not.toContain("pdf_queued");
      }
    }
  });

  it("validates known workers and phases", () => {
    expect(isKnownLlmJobWorker("guideline")).toBe(true);
    expect(isKnownLlmJobWorker("unknown-worker")).toBe(false);
    expect(() =>
      assertKnownLlmJobPhase("document", "ingest", "completed"),
    ).not.toThrow();
    expect(() =>
      assertKnownLlmJobPhase("document", "ingest", "bad_phase"),
    ).toThrow(/Unknown LLM job phase/);
  });

  it("describes canonical trial matcher runtime phases", () => {
    expect(
      getLlmJobDefinition("trial-matcher")?.jobTypes["trial-matching"],
    ).toEqual(
      expect.objectContaining({
        defaultPhase: "search",
        phases: expect.arrayContaining(["search", "assess", "finalize"]),
      }),
    );
    expect(() =>
      assertKnownLlmJobPhase("trial-matcher", "trial-matching", "assess"),
    ).not.toThrow();
  });
});
