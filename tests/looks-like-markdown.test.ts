import { describe, expect, it } from "vitest";

import { looksLikeMarkdown } from "~/lib/markdown/looks-like-markdown";

describe("looksLikeMarkdown", () => {
  it("detects common markdown patterns", () => {
    expect(looksLikeMarkdown("# Heading")).toBe(true);
    expect(looksLikeMarkdown("**bold**")).toBe(true);
    expect(looksLikeMarkdown("- item")).toBe(true);
    expect(looksLikeMarkdown("```ts\nconsole.log('hi')\n```")).toBe(true);
  });

  it("returns false for plain text", () => {
    expect(looksLikeMarkdown("Just some words.")).toBe(false);
    expect(looksLikeMarkdown("Paragraph one.\n\nParagraph two.")).toBe(false);
    expect(looksLikeMarkdown("$$x^2$$")).toBe(false);
  });
});
