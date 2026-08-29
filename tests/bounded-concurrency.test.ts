import { describe, expect, it } from "vitest";

import {
  mapWithConcurrencyLimit,
  runWithConcurrencyLimit,
} from "~/lib/services/bounded-concurrency";

describe("bounded concurrency", () => {
  it("never dispatches more than four independent children", async () => {
    let active = 0;
    let maximum = 0;
    await runWithConcurrencyLimit(
      Array.from({ length: 12 }, (_, index) => index),
      4,
      async () => {
        active += 1;
        maximum = Math.max(maximum, active);
        await Promise.resolve();
        active -= 1;
      },
    );
    expect(maximum).toBe(4);
    expect(active).toBe(0);
  });

  it("preserves input order while mapping concurrently", async () => {
    const result = await mapWithConcurrencyLimit(
      [3, 1, 2],
      2,
      async (value) => {
        await Promise.resolve();
        return value * 10;
      },
    );

    expect(result).toEqual([30, 10, 20]);
  });
});
