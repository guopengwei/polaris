import { describe, expect, it } from "vitest";

import { getAssistantMessageContentClassName } from "~/lib/assistant/message-styles";

describe("assistant message styles", () => {
  it("uses user-scoped overrides for the user bubble surface", () => {
    const className = getAssistantMessageContentClassName("user");

    expect(className).toContain("group-[.is-user]:!bg-primary");
    expect(className).toContain("group-[.is-user]:!text-primary-foreground");
    expect(className).toContain("group-[.is-user]:!px-5");
    expect(className).toContain("group-[.is-user]:!py-3.5");
  });

  it("keeps assistant bubbles on the card surface", () => {
    const className = getAssistantMessageContentClassName("assistant");

    expect(className).toContain("bg-card");
    expect(className).toContain("ring-1");
    expect(className).toContain("ring-border/60");
  });
});
