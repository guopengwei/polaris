import { describe, expect, it } from "vitest";

import {
  clampDeepSearchRounds,
  DEFAULT_DEEP_SEARCH_ROUNDS,
  MAX_DEEP_SEARCH_ROUNDS,
  MIN_DEEP_SEARCH_ROUNDS,
} from "~/lib/constants/deep-search";

describe("clampDeepSearchRounds", () => {
  it("returns the default round count when input is missing", () => {
    expect(clampDeepSearchRounds(undefined)).toBe(DEFAULT_DEEP_SEARCH_ROUNDS);
    expect(clampDeepSearchRounds(Number.NaN)).toBe(DEFAULT_DEEP_SEARCH_ROUNDS);
  });

  it("clamps values below the minimum", () => {
    expect(clampDeepSearchRounds(0)).toBe(MIN_DEEP_SEARCH_ROUNDS);
    expect(clampDeepSearchRounds(-10)).toBe(MIN_DEEP_SEARCH_ROUNDS);
  });

  it("rounds non-integer values to the nearest round and clamps to the maximum", () => {
    expect(clampDeepSearchRounds(2.4)).toBe(2);
    expect(clampDeepSearchRounds(2.7)).toBe(3);
    expect(clampDeepSearchRounds(99)).toBe(MAX_DEEP_SEARCH_ROUNDS);
  });
});
