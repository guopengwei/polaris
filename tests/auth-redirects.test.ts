import { describe, expect, it } from "vitest";
import {
  DEFAULT_SIGN_IN_REDIRECT,
  resolvePostProfileRedirectTarget,
} from "~/lib/auth/redirects";

describe("post-profile redirects", () => {
  it("preserves same-origin application paths", () => {
    expect(resolvePostProfileRedirectTarget("/dashboard?tab=care")).toBe(
      "/dashboard?tab=care",
    );
  });

  it.each([
    "//evil.example/steal",
    "  //evil.example/steal  ",
    "https://evil.example/steal",
  ])("rejects external redirect target %s", (candidate) => {
    expect(resolvePostProfileRedirectTarget(candidate)).toBe(
      DEFAULT_SIGN_IN_REDIRECT,
    );
  });
});
