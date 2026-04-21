import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("~/hooks/use-hydrated", () => ({
  useHydrated: () => false,
}));

describe("Streamdown", () => {
  it("renders a fallback div for non-markdown content", async () => {
    const { Streamdown } = await import("~/components/ui/streamdown");
    render(<Streamdown className="demo">Plain text</Streamdown>);

    const fallback = screen.getByText("Plain text");
    expect(fallback.tagName).toBe("DIV");
    expect(fallback.className).toContain("demo");
    expect(fallback.className).toContain("whitespace-pre-wrap");
  });

  it("renders a fallback div for markdown content before hydration", async () => {
    const { Streamdown } = await import("~/components/ui/streamdown");
    render(<Streamdown className="md">**bold**</Streamdown>);

    const fallback = screen.getByText("**bold**");
    expect(fallback.tagName).toBe("DIV");
    expect(fallback.className).toContain("md");
    expect(fallback.className).toContain("whitespace-pre-wrap");
  });
});
