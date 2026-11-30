import {
  generateDeepSearchReport,
  runDeepSearchRound,
} from "@workers/deep-search/gemini-grounding";
import { translateMarkdownReport } from "@workers/deep-search/index";
import { expect, it, vi } from "vitest";

it.each(["round", "report", "translation"])(
  "aborts the %s provider before any late result can publish",
  async (kind) => {
    vi.useFakeTimers();
    try {
      const generateContent = vi.fn().mockReturnValue(new Promise(() => {}));
      const client = { google: { models: { generateContent } } as never };
      const deadlineAt = Date.now() + 25;
      const input = {
        userQuery: "Question",
        patientContext: "Synthetic context",
      };
      const result =
        kind === "round"
          ? runDeepSearchRound(
              client,
              { ...input, roundNumber: 1, intent: "deep_dive" },
              { deadlineAt },
            )
          : kind === "report"
            ? generateDeepSearchReport(
                client,
                { ...input, rounds: [], citations: [] },
                { deadlineAt },
              )
            : translateMarkdownReport(
                client,
                "Report",
                "en",
                "model",
                deadlineAt,
              );
      const assertion = expect(result).rejects.toThrow(/timed out/i);
      await vi.advanceTimersByTimeAsync(25);
      await assertion;
      const request = generateContent.mock.calls[0]?.[0];
      expect(request.config.abortSignal.aborted).toBe(true);
      expect(request.config.tools).toEqual([{ googleSearch: {} }]);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  },
);
