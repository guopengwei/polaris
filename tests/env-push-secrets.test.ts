import { describe, expect, it } from "vitest";

import { WORKER_SECRETS } from "../scripts/env/push-secrets.mjs";

describe("env push worker secret mappings", () => {
  it("pushes GEMINI_API_KEY to the pro reports worker", () => {
    expect(WORKER_SECRETS["wrangler.pro-reports.jsonc"]).toEqual([
      "GEMINI_API_KEY",
    ]);
  });
});
