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
    expect(link.getAttribute("referrerpolicy")).toBe("no-referrer");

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

  it("renders non-http and protocol-relative links as inert text", () => {
    render(
      <MarkdownRenderer>
        {[
          "[JavaScript](javascript:alert(1))",
          "[Data](data:text/html;base64,PHNjcmlwdD4=)",
          "[Protocol relative](//tracker.example/visit)",
          "[Email](mailto:patient@example.com)",
          "[Relative](/dashboard/documents)",
        ].join("\n\n")}
      </MarkdownRenderer>,
    );

    expect(screen.queryAllByRole("link")).toHaveLength(0);
    expect(screen.getByText("JavaScript")).not.toBeNull();
    expect(screen.getByText("Data")).not.toBeNull();
    expect(screen.getByText("Protocol relative")).not.toBeNull();
    expect(screen.getByText("Email")).not.toBeNull();
    expect(screen.getByText("Relative")).not.toBeNull();
    expect(
      document.querySelectorAll("[data-markdown-link-blocked]"),
    ).toHaveLength(5);
  });

  it("does not fetch remote or data URL images and renders safe alt text", () => {
    const components = {
      img: ({ alt, ...props }) => (
        <img alt={alt ?? ""} data-testid="custom-image" {...props} />
      ),
    } satisfies MarkdownComponents;

    render(
      <MarkdownRenderer components={components}>
        {[
          "![Remote tracking pixel](https://tracker.example/pixel.gif)",
          "![Data image](data:image/svg+xml,%3Csvg%3E)",
          "![Protocol-relative image](//tracker.example/pixel.gif)",
        ].join("\n\n")}
      </MarkdownRenderer>,
    );

    expect(document.querySelector("img")).toBeNull();
    expect(screen.queryByTestId("custom-image")).toBeNull();
    expect(
      screen.getByRole("img", { name: "Remote tracking pixel" }),
    ).not.toBeNull();
    expect(screen.getByRole("img", { name: "Data image" })).not.toBeNull();
    expect(
      screen.getByRole("img", { name: "Protocol-relative image" }),
    ).not.toBeNull();
  });

  it("applies URL policy before custom link components", () => {
    const components = {
      a: ({ children, ...props }) => (
        <a data-testid="custom-link" {...props}>
          {children}
        </a>
      ),
    } satisfies MarkdownComponents;

    render(
      <MarkdownRenderer components={components}>
        [Unsafe](javascript:alert(1)) [Safe](https://example.com/resource)
      </MarkdownRenderer>,
    );

    expect(screen.getAllByTestId("custom-link")).toHaveLength(1);
    expect(
      screen.getByRole("link", { name: "Safe" }).getAttribute("href"),
    ).toBe("https://example.com/resource");
    expect(screen.getByText("Unsafe").closest("a")).toBeNull();
  });
});
