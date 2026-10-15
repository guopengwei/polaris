import { parseMarkdownToBlocks } from "@workers/pdf/utils/markdown-parser";
import { describe, expect, it } from "vitest";

describe("pdf markdown parser", () => {
  it("does not duplicate raw Markdown for linked list items", () => {
    const [block] = parseMarkdownToBlocks(
      "- Source protocol: [Trial](https://example.org/trial)",
    );
    if (block?.type !== "list") throw new Error("Missing list");
    expect(block.items).toEqual(["Source protocol: Trial"]);
    expect(block.itemRuns[0]).toContainEqual({
      text: "Trial",
      href: "https://example.org/trial",
    });
  });
  it("maps headings, links, lists, tables, and code blocks", () => {
    const markdown = [
      "# Report Title",
      "",
      "Paragraph with a [source](https://example.com/source).",
      "",
      "- first item",
      "- second item",
      "",
      "| Test | Value |",
      "| --- | --- |",
      "| EGFR | Positive |",
      "",
      "```ts",
      "const score = 42;",
      "```",
    ].join("\n");

    const blocks = parseMarkdownToBlocks(markdown);

    expect(blocks[0]).toEqual({
      type: "heading",
      depth: 1,
      text: "Report Title",
      runs: [{ text: "Report Title" }],
    });

    const paragraph = blocks.find((block) => block.type === "paragraph");
    expect(paragraph).toBeDefined();
    expect(paragraph?.type).toBe("paragraph");
    if (paragraph?.type === "paragraph") {
      expect(paragraph.text).toBe("Paragraph with a source.");
      expect(paragraph.runs).toContainEqual({
        text: "source",
        href: "https://example.com/source",
      });
    }

    const list = blocks.find((block) => block.type === "list");
    expect(list).toBeDefined();
    if (list?.type === "list") {
      expect(list.items).toEqual(["first item", "second item"]);
    }

    const table = blocks.find((block) => block.type === "table");
    expect(table).toBeDefined();
    if (table?.type === "table") {
      expect(table.headers).toEqual(["Test", "Value"]);
      expect(table.rows).toEqual([["EGFR", "Positive"]]);
    }

    const code = blocks.find((block) => block.type === "code");
    expect(code).toBeDefined();
    if (code?.type === "code") {
      expect(code.language).toBe("ts");
      expect(code.text).toBe("const score = 42;");
    }
  });

  it("preserves inline emphasis without printing long source URLs", () => {
    const [paragraph] = parseMarkdownToBlocks(
      "**Trial Evidence:** Benefit was [reported](https://example.com/very/long/source).",
    );

    expect(paragraph?.type).toBe("paragraph");
    if (paragraph?.type === "paragraph") {
      expect(paragraph.text).toBe("Trial Evidence: Benefit was reported.");
      expect(paragraph.text).not.toContain("https://");
      expect(paragraph.runs).toContainEqual({
        text: "Trial Evidence:",
        bold: true,
      });
    }
  });

  it("preserves nested list details in ordered list items", () => {
    const markdown = [
      "1. **Path A**",
      "   - Mechanism: Cytotoxic combination",
      "   - Evidence Level: Category 1",
      "   - Protocol: Gemcitabine, Abraxane",
      "2. **Path B**",
      "   - Mechanism: Multi-agent regimen",
    ].join("\n");

    const blocks = parseMarkdownToBlocks(markdown);
    const list = blocks.find((block) => block.type === "list");

    expect(list).toBeDefined();
    if (list?.type === "list") {
      expect(list.ordered).toBe(true);
      expect(list.items[0]).toContain("Path A");
      expect(list.items[0]).toContain("Mechanism: Cytotoxic combination");
      expect(list.items[0]).toContain("Evidence Level: Category 1");
      expect(list.items[0]).toContain("Protocol: Gemcitabine, Abraxane");
      expect(list.itemRuns[0]?.map((run) => run.text).join(" ")).toContain(
        "Mechanism: Cytotoxic combination",
      );
      expect(list.items[1]).toContain("Path B");
      expect(list.items[1]).toContain("Mechanism: Multi-agent regimen");
    }
  });
});
