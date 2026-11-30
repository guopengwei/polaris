import { afterEach, describe, expect, it, vi } from "vitest";
import { getFreeTrialCreditsLimit } from "~/lib/services/credits.server";

describe("free trial credit limit", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each([0, 1, 9, 10, 20, 200])(
    "preserves the configured limit %i",
    (value) => {
      vi.stubGlobal("__CLOUDFLARE_ENV__", {
        FREE_TRIAL_CREDITS: String(value),
      });
      expect(getFreeTrialCreditsLimit()).toBe(value);
    },
  );

  it.each([undefined, "invalid", "-1", "  "])("defaults for %s", (value) => {
    vi.stubGlobal("__CLOUDFLARE_ENV__", { FREE_TRIAL_CREDITS: value });
    expect(getFreeTrialCreditsLimit()).toBe(200);
  });

  it("honors a zero binding even when unrelated process and browser globals differ", () => {
    vi.stubGlobal("__CLOUDFLARE_ENV__", { FREE_TRIAL_CREDITS: "0" });
    expect(getFreeTrialCreditsLimit()).toBe(0);
    vi.stubEnv("FREE_TRIAL_CREDITS", "10");
    vi.stubGlobal("ENV", { FREE_TRIAL_CREDITS: 200 });
    expect(getFreeTrialCreditsLimit()).toBe(0);
  });
});
