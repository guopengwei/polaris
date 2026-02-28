import { parseMarkdownToBlocks } from "@workers/pdf/utils/markdown-parser";
import { describe, expect, it } from "vitest";

describe("pdf markdown parser", () => {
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
    });

    const paragraph = blocks.find((block) => block.type === "paragraph");
    expect(paragraph).toBeDefined();
    expect(paragraph?.type).toBe("paragraph");
    if (paragraph?.type === "paragraph") {
      expect(paragraph.text).toContain("source (https://example.com/source)");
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
});
