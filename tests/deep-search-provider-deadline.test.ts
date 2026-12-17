import {
  generateDeepSearchReport,
  runDeepSearchRound,
  runDeepSearchRoundV3,
} from "@workers/deep-search/gemini-grounding";
import { translateMarkdownReport } from "@workers/deep-search/index";
import { buildGroundedEvidenceBundle } from "@workers/shared/grounded-evidence";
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
        patientContext: "Synthetic NSCLC context",
      };
      const result =
        kind === "round"
          ? runDeepSearchRound(
              client,
              { ...input, roundNumber: 1, intent: "deep_dive" },
              {
                deadlineAt,
                searchEnv: { GROUNDED_EVIDENCE_V1_DEEP_SEARCH: "true" },
              },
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
      if (kind === "round")
        expect(request.config.tools).toEqual([{ googleSearch: {} }]);
      else expect(request.config.tools).toBeUndefined();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  },
);

const citationRedirect =
  "https://vertexaisearch.cloud.google.com/grounding-api-redirect/fixture";
function interaction(url = "https://example.org/study") {
  const text = "A study reported an outcome.";
  return {
    status: "completed",
    outputs: [
      { type: "google_search_call", arguments: { queries: ["study"] } },
      {
        type: "text",
        text,
        annotations: [
          { type: "url_citation", url, start_index: 0, end_index: text.length },
        ],
      },
    ],
  };
}

const searchEnv = { GROUNDED_EVIDENCE_V1_DEEP_SEARCH: "true" };

const round = {
  roundNumber: 1,
  intent: "broad",
  userQuery: "Synthetic research question for lung cancer",
} as const;

it.each(["collection", "redirect"])(
  "aborts stalled V3 %s and ignores late redirects without storing evidence",
  async (phase) => {
    vi.useFakeTimers();
    const fetcher = vi.spyOn(globalThis, "fetch");
    try {
      let finish!: (response: Response) => void;
      const late = new Promise<Response>((resolve) => {
        finish = resolve;
      });
      if (phase === "redirect")
        fetcher.mockResolvedValueOnce(
          Response.json(interaction(citationRedirect)),
        );
      fetcher.mockReturnValue(late);
      const generateContent = vi.fn();
      const onBundleCollected = vi.fn();
      const result = runDeepSearchRoundV3(
        { google: { models: { generateContent } } as never, apiKey: "fixture" },
        round,
        { deadlineAt: Date.now() + 25, onBundleCollected, searchEnv },
      );
      const rejected = expect(result).rejects.toMatchObject({
        name: "TimeoutError",
      });
      await vi.advanceTimersByTimeAsync(25);
      await rejected;
      expect(fetcher.mock.calls.at(-1)?.[1]?.signal?.aborted).toBe(true);
      finish(
        phase === "redirect"
          ? new Response(null, {
              status: 302,
              headers: { location: citationRedirect },
            })
          : Response.json(interaction(citationRedirect)),
      );
      await vi.advanceTimersByTimeAsync(0);
      expect(fetcher).toHaveBeenCalledTimes(phase === "redirect" ? 2 : 1);
      expect(onBundleCollected).not.toHaveBeenCalled();
      expect(generateContent).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      fetcher.mockRestore();
      vi.useRealTimers();
    }
  },
);

it.each([false, true])(
  "only grants V3 transformation the remaining attempt time (cached bundle=%s)",
  async (cached) => {
    vi.useFakeTimers();
    const fetcher = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(Response.json(interaction()));
    try {
      const generateContent = vi.fn().mockReturnValue(new Promise(() => {}));
      const result = runDeepSearchRoundV3(
        { google: { models: { generateContent } } as never, apiKey: "fixture" },
        round,
        {
          deadlineAt: Date.now() + 25,
          searchEnv,
          existingBundle: cached
            ? buildGroundedEvidenceBundle(interaction())
            : null,
          onBundleCollected: () =>
            new Promise((resolve) => setTimeout(resolve, 15)),
        },
      );
      const rejected = expect(result).rejects.toMatchObject({
        name: "TimeoutError",
      });
      await vi.advanceTimersByTimeAsync(25);
      await rejected;
      expect(fetcher).toHaveBeenCalledTimes(cached ? 0 : 1);
      expect(generateContent).toHaveBeenCalledOnce();
      expect(generateContent.mock.calls[0]?.[0].config).toMatchObject({
        httpOptions: { timeout: cached ? 25 : 10 },
        abortSignal: { aborted: true },
      });
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      fetcher.mockRestore();
      vi.useRealTimers();
    }
  },
);

it.each(["round", "report"])(
  "discards %s provider text at the adapter while preserving retries",
  async (kind) => {
    const generateContent = vi
      .fn()
      .mockRejectedValue(
        Object.assign(new Error("fictional private clinical fragment"), {
          status: 503,
        }),
      );
    const client = { google: { models: { generateContent } } as never };
    const result =
      kind === "round"
        ? runDeepSearchRound(
            client,
            { ...round, patientContext: "fixture" },
            { searchEnv },
          )
        : generateDeepSearchReport(client, {
            userQuery: "question",
            patientContext: "fixture",
            rounds: [],
            citations: [],
          });
    await expect(result).rejects.toMatchObject({
      message: "provider_request_failed",
      retryable: true,
    });
  },
);
