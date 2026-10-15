import { marked } from "marked";

export type MarkdownBlock =
  | { type: "blockquote"; blocks: MarkdownBlock[] }
  | {
      type: "heading";
      depth: number;
      text: string;
      runs: MarkdownTextRun[];
    }
  | {
      type: "paragraph";
      text: string;
      runs: MarkdownTextRun[];
    }
  | {
      type: "list";
      ordered: boolean;
      items: string[];
      itemRuns: MarkdownTextRun[][];
    }
  | {
      type: "table";
      headers: string[];
      rows: string[][];
      headerRuns: MarkdownTextRun[][];
      rowRuns: MarkdownTextRun[][][];
    }
  | {
      type: "code";
      language: string | null;
      text: string;
    };

export type MarkdownTextRun = {
  text: string;
  bold?: boolean;
  italic?: boolean;
  code?: boolean;
  href?: string;
};

type InlineToken = {
  type: string;
  text?: string;
  href?: string;
  tokens?: InlineToken[];
  items?: InlineToken[];
};

function flattenInlineTokens(tokens: InlineToken[] | undefined): string {
  if (!tokens || tokens.length === 0) {
    return "";
  }

  return tokens
    .map((token) => {
      if (token.items)
        return ` ${token.items.map((item) => flattenInlineTokens(item.tokens) || item.text || "").join("; ")}`;
      if (token.type === "link") {
        const linkText = flattenInlineTokens(token.tokens) || token.text || "";
        return linkText;
      }

      if (token.tokens && token.tokens.length > 0) {
        return flattenInlineTokens(token.tokens);
      }

      return token.text ?? "";
    })
    .join("");
}

function isSafePdfLink(href: string | undefined): href is string {
  if (!href) return false;
  try {
    return new URL(href).protocol === "https:";
  } catch {
    return false;
  }
}

function collectInlineRuns(
  tokens: InlineToken[] | undefined,
  inherited: Omit<MarkdownTextRun, "text"> = {},
): MarkdownTextRun[] {
  if (!tokens || tokens.length === 0) return [];

  const runs: MarkdownTextRun[] = [];
  for (const token of tokens) {
    if (token.items) {
      for (const item of token.items)
        runs.push(
          { text: " • " },
          ...collectInlineRuns(item.tokens, inherited),
        );
      continue;
    }
    const nextStyle = { ...inherited };
    if (token.type === "strong") nextStyle.bold = true;
    if (token.type === "em") nextStyle.italic = true;
    if (token.type === "codespan") nextStyle.code = true;
    if (token.type === "link" && isSafePdfLink(token.href)) {
      nextStyle.href = token.href;
    }

    if (token.tokens && token.tokens.length > 0) {
      runs.push(...collectInlineRuns(token.tokens, nextStyle));
      continue;
    }

    if (token.text) {
      runs.push({ text: token.text.replace(/\s+/gu, " "), ...nextStyle });
    }
  }

  return runs.reduce<MarkdownTextRun[]>((merged, run) => {
    const previous = merged.at(-1);
    if (
      previous &&
      previous.bold === run.bold &&
      previous.italic === run.italic &&
      previous.code === run.code &&
      previous.href === run.href
    ) {
      previous.text += run.text;
    } else {
      merged.push({ ...run });
    }
    return merged;
  }, []);
}

function normalizeText(text: string): string {
  return text.replace(/\s+/gu, " ").trim();
}

function mergeListItemRuns(item: {
  text?: string;
  tokens?: InlineToken[];
}): MarkdownTextRun[] {
  return collectInlineRuns(
    item.tokens?.length ? item.tokens : marked.Lexer.lexInline(item.text ?? ""),
  );
}

function mergeListItemText(item: {
  text?: string;
  tokens?: InlineToken[];
}): string {
  return normalizeText(
    mergeListItemRuns(item)
      .map((run) => run.text)
      .join(""),
  );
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
      case "blockquote": {
        blocks.push({
          type: "blockquote",
          blocks: parseMarkdownToBlocks(token.text ?? ""),
        });
        break;
      }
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
          runs: collectInlineRuns(token.tokens),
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
        blocks.push({
          type: "paragraph",
          text,
          runs: collectInlineRuns(token.tokens),
        });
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
          itemRuns: (token.items ?? []).map(mergeListItemRuns),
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
          headerRuns: (token.header ?? []).map((cell) =>
            collectInlineRuns(cell.tokens),
          ),
          rowRuns: (token.rows ?? []).map((row) =>
            row.map((cell) => collectInlineRuns(cell.tokens)),
          ),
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
