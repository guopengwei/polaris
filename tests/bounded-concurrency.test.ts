import { describe, expect, it } from "vitest";

import { runWithConcurrencyLimit } from "~/lib/services/bounded-concurrency";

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
});
