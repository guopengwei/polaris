import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MarkdownRenderer } from "~/components/ui/markdown-renderer";
import type { MarkdownComponents } from "~/components/ui/markdown-types";

describe("MarkdownRenderer", () => {
  it("renders GFM markdown and skips raw HTML", () => {
    render(
      <MarkdownRenderer>
        {[
          "# Heading",
          "",
          "**Bold** [Example](https://example.com)",
          "",
          "| Name | Value |",
          "| ---- | ----- |",
          "| Foo | Bar |",
          "",
          "<script>alert('xss')</script>",
        ].join("\n")}
      </MarkdownRenderer>,
    );

    expect(screen.getByRole("heading", { name: "Heading" })).not.toBeNull();
    expect(screen.getByText("Bold")).not.toBeNull();

    const link = screen.getByRole("link", { name: "Example" });
    expect(link.getAttribute("href")).toBe("https://example.com");
    expect(link.getAttribute("target")).toBe("_blank");
    expect(link.getAttribute("rel")).toBe("noopener noreferrer");

    expect(screen.getByRole("table")).not.toBeNull();
    expect(screen.getByText("Foo")).not.toBeNull();
    expect(screen.queryByText("alert('xss')")).toBeNull();
  });

  it("supports component overrides", () => {
    const components = {
      table: ({ children, ...props }) => (
        <table data-testid="custom-table" {...props}>
          {children}
        </table>
      ),
      td: ({ children, ...props }) => (
        <td data-testid="custom-cell" {...props}>
          {children}
        </td>
      ),
    } satisfies MarkdownComponents;

    render(
      <MarkdownRenderer components={components}>
        {["| Name |", "| ---- |", "| Value |"].join("\n")}
      </MarkdownRenderer>,
    );

    expect(screen.getByTestId("custom-table")).not.toBeNull();
    expect(screen.getByTestId("custom-cell").textContent).toBe("Value");
  });
});
