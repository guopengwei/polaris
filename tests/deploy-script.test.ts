import { describe, expect, it } from "vitest";

import { buildDeployArgs } from "../scripts/deploy.mjs";

describe("deploy script", () => {
  it("deploys the main app from the generated server Wrangler config", () => {
    expect(buildDeployArgs()).toEqual([
      "deploy",
      "--config",
      "build/server/wrangler.json",
    ]);
  });
});
