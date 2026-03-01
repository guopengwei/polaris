import { marked } from "marked";

export type MarkdownBlock =
  | {
      type: "heading";
      depth: number;
      text: string;
    }
  | {
      type: "paragraph";
      text: string;
    }
  | {
      type: "list";
      ordered: boolean;
      items: string[];
    }
  | {
      type: "table";
      headers: string[];
      rows: string[][];
    }
  | {
      type: "code";
      language: string | null;
      text: string;
    };

type InlineToken = {
  type: string;
  text?: string;
  href?: string;
  tokens?: InlineToken[];
};

function flattenInlineTokens(tokens: InlineToken[] | undefined): string {
  if (!tokens || tokens.length === 0) {
    return "";
  }

  return tokens
    .map((token) => {
      if (token.type === "link") {
        const linkText = flattenInlineTokens(token.tokens) || token.text || "";
        if (token.href) {
          return `${linkText} (${token.href})`;
        }
        return linkText;
      }

      if (token.tokens && token.tokens.length > 0) {
        return flattenInlineTokens(token.tokens);
      }

      return token.text ?? "";
    })
    .join("");
}

function normalizeText(text: string): string {
  return text.replace(/\s+/gu, " ").trim();
}

function normalizeListItemText(value: string): string {
  return normalizeText(value.replace(/[*_`~]/gu, ""));
}

function mergeListItemText(item: {
  text?: string;
  tokens?: InlineToken[];
}): string {
  const inlineText = normalizeText(flattenInlineTokens(item.tokens));
  const rawText = normalizeListItemText(item.text ?? "");

  if (!inlineText) {
    return rawText;
  }
  if (!rawText) {
    return inlineText;
  }

  if (rawText.startsWith(inlineText) && rawText.length > inlineText.length) {
    return rawText;
  }

  if (rawText.length > inlineText.length) {
    return normalizeText(`${inlineText} ${rawText}`);
  }

  return inlineText;
}

function tableCellText(cell: { text: string; tokens?: InlineToken[] }): string {
  const fromTokens = flattenInlineTokens(cell.tokens);
  if (fromTokens.trim().length > 0) {
    return normalizeText(fromTokens);
  }
  return normalizeText(cell.text);
}

export function parseMarkdownToBlocks(markdown: string): MarkdownBlock[] {
  const tokens = marked.lexer(markdown, { gfm: true }) as Array<{
    type: string;
    depth?: number;
    text?: string;
    lang?: string;
    ordered?: boolean;
    tokens?: InlineToken[];
    items?: Array<{ text?: string; tokens?: InlineToken[] }>;
    header?: Array<{ text: string; tokens?: InlineToken[] }>;
    rows?: Array<Array<{ text: string; tokens?: InlineToken[] }>>;
  }>;

  const blocks: MarkdownBlock[] = [];

  for (const token of tokens) {
    switch (token.type) {
      case "heading": {
        const text = normalizeText(
          flattenInlineTokens(token.tokens) || token.text || "",
        );
        if (!text) {
          continue;
        }
        blocks.push({
          type: "heading",
          depth: token.depth ?? 1,
          text,
        });
        break;
      }
      case "paragraph": {
        const text = normalizeText(
          flattenInlineTokens(token.tokens) || token.text || "",
        );
        if (!text) {
          continue;
        }
        blocks.push({ type: "paragraph", text });
        break;
      }
      case "list": {
        const items = (token.items ?? [])
          .map((item) => mergeListItemText(item))
          .filter((item) => item.length > 0);

        if (items.length === 0) {
          continue;
        }

        blocks.push({
          type: "list",
          ordered: Boolean(token.ordered),
          items,
        });
        break;
      }
      case "table": {
        const headers = (token.header ?? []).map(tableCellText);
        const rows = (token.rows ?? []).map((row) => row.map(tableCellText));

        if (headers.length === 0 && rows.length === 0) {
          continue;
        }

        blocks.push({
          type: "table",
          headers,
          rows,
        });
        break;
      }
      case "code": {
        const text = token.text?.trim();
        if (!text) {
          continue;
        }
        blocks.push({
          type: "code",
          language: token.lang?.trim() || null,
          text,
        });
        break;
      }
      default:
        break;
    }
  }

  return blocks;
}
