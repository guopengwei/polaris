import { describe, expect, it } from "vitest";

import { getAvatarUrl } from "~/lib/utils";

describe("avatar URL privacy", () => {
  it("does not load third-party profile or placeholder images", () => {
    const result = getAvatarUrl(
      "https://tracking.example/pixel.png",
      "Patient Name",
    );

    expect(result.avatarUrl).toBeNull();
    expect(result.placeholderUrl).toMatch(/^data:image\/svg\+xml,/);
    expect(result.placeholderUrl).not.toContain("Patient%20Name");
  });

  it("serves managed avatars through the authorized local image route", () => {
    const result = getAvatarUrl("user-avatar/user-1/avatar.png", "Patient");

    expect(result.avatarUrl).toBe("/images/user-avatar/user-1/avatar.png");
  });
});
