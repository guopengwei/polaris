import { describe, expect, it } from "vitest";

import { consumeFetcherDataOnce } from "~/lib/fetcher/consume-fetcher-data-once";

describe("consumeFetcherDataOnce", () => {
  it("returns fetcher data only once per response object", () => {
    const firstResponse = {
      success: true,
      intent: "select-guideline" as const,
      guidelineId: "Pancreatic Cancer",
    };
    const lastDataRef: { current: typeof firstResponse | undefined } = {
      current: undefined,
    };

    expect(consumeFetcherDataOnce("idle", firstResponse, lastDataRef)).toBe(
      firstResponse,
    );
    expect(
      consumeFetcherDataOnce("idle", firstResponse, lastDataRef),
    ).toBeNull();
  });

  it("allows a new response object, even with the same payload", () => {
    const firstResponse = {
      success: true,
      intent: "select-guideline" as const,
    };
    const secondResponse = {
      success: true,
      intent: "select-guideline" as const,
    };
    const lastDataRef: { current: typeof firstResponse | undefined } = {
      current: undefined,
    };

    expect(consumeFetcherDataOnce("idle", firstResponse, lastDataRef)).toBe(
      firstResponse,
    );
    expect(consumeFetcherDataOnce("idle", secondResponse, lastDataRef)).toBe(
      secondResponse,
    );
  });

  it("ignores non-idle states and empty data", () => {
    const response = { success: true, intent: "select-guideline" as const };
    const lastDataRef: { current: typeof response | undefined } = {
      current: undefined,
    };

    expect(
      consumeFetcherDataOnce("submitting", response, lastDataRef),
    ).toBeNull();
    expect(lastDataRef.current).toBeUndefined();
    expect(consumeFetcherDataOnce("idle", undefined, lastDataRef)).toBeNull();
  });
});
