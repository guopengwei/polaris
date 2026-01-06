type ParsedReferenceItem = {
  itemNumber: number;
  citeIds: number[];
  text: string;
};

const REFERENCES_HEADING_REGEX = /^#{2,6}\s*(?:8[).]?\s*)?References\s*$/im;

const SOURCES_HEADING_REGEX =
  /^\s*(?:#{1,6}\s*)?\*{0,2}Sources:?\*{0,2}\s*:?\s*$/i;

const CITE_BLOCK_REGEX = /\[cite:\s*([^\]]+?)\]/i;

function normalizeNewlines(markdown: string): string {
  return markdown.replaceAll("\r\n", "\n");
}

function stripSectionNumbersFromHeadings(markdown: string): string {
  return markdown.replaceAll(
    /^(#{2,6})\s*\d{1,2}\s*[.)-]\s+(.*)$/gm,
    (_match, headingPrefix: string, title: string) =>
      `${headingPrefix} ${title}`.trimEnd(),
  );
}

function removeTrailingSourcesBlock(markdown: string): string {
  const lines = markdown.split("\n");
  let startIndex = -1;
  for (let index = lines.length - 1; index >= 0; index -= 1) {
    if (SOURCES_HEADING_REGEX.test(lines[index] ?? "")) {
      startIndex = index;
      break;
    }
  }
  if (startIndex === -1) return markdown;
  return lines.slice(0, startIndex).join("\n").trimEnd();
}

function parseNumericIds(value: string): number[] {
  const matches = value.match(/\d+/g) ?? [];
  const seen = new Set<number>();
  const result: number[] = [];
  for (const match of matches) {
    const parsed = Number.parseInt(match, 10);
    if (!Number.isFinite(parsed)) continue;
    if (seen.has(parsed)) continue;
    seen.add(parsed);
    result.push(parsed);
  }
  return result;
}

function parseReferenceItems(sectionBody: string): ParsedReferenceItem[] {
  const lines = sectionBody.split("\n");
  const items: ParsedReferenceItem[] = [];
  let currentNumber: number | null = null;
  let buffer: string[] = [];

  const flush = () => {
    if (currentNumber == null) return;
    const raw = buffer.join("\n").trim();
    if (raw.length === 0) return;
    const citeIds = Array.from(raw.matchAll(/\[cite:\s*([0-9]+)\]/gi))
      .map((match) => Number.parseInt(match[1] ?? "", 10))
      .filter((value) => Number.isFinite(value));

    const text = raw
      .replaceAll(/\[cite:\s*[0-9]+\]/gi, "")
      .replaceAll(/\s+\)/g, ")")
      .replaceAll(/\s+\]/g, "]")
      .trim();

    items.push({
      itemNumber: currentNumber,
      citeIds,
      text,
    });
  };

  for (const line of lines) {
    if (SOURCES_HEADING_REGEX.test(line)) break;

    const start = line.match(/^\s*(\d+)\.\s+(.*)$/);
    if (start) {
      flush();
      currentNumber = Number.parseInt(start[1] ?? "", 10);
      buffer = [start[2] ?? ""];
      continue;
    }

    if (currentNumber != null) {
      buffer.push(line);
    }
  }

  flush();
  return items;
}

function formatReferenceItem(text: string): string {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length <= 1) return lines[0] ?? "";
  return lines
    .map((line, index) => (index === 0 ? line : `  ${line}`))
    .join("\n");
}

type CleanResult = {
  body: string;
  headingLine: string;
  orderedReferences: string[];
};

function cleanCitationsAndReferences(markdown: string): CleanResult | null {
  const match = REFERENCES_HEADING_REGEX.exec(markdown);
  if (!match || match.index == null) return null;

  const headingStart = match.index;
  const headingLineEnd = markdown.indexOf("\n", headingStart);
  const headingLine =
    headingLineEnd === -1
      ? markdown.slice(headingStart).trimEnd()
      : markdown.slice(headingStart, headingLineEnd).trimEnd();

  const body = markdown.slice(0, headingStart).trimEnd();
  const referencesContent =
    headingLineEnd === -1 ? "" : markdown.slice(headingLineEnd + 1);

  const items = parseReferenceItems(referencesContent);
  if (items.length === 0) return null;
  const citeIdToText = new Map<number, string>();
  const itemNumberToText = new Map<number, string>();
  let anyCiteIds = false;

  for (const item of items) {
    if (item.text.length > 0) {
      itemNumberToText.set(item.itemNumber, item.text);
    }
    if (item.citeIds.length > 0) {
      anyCiteIds = true;
      for (const citeId of item.citeIds) {
        if (!citeIdToText.has(citeId) && item.text.length > 0) {
          citeIdToText.set(citeId, item.text);
        }
      }
    }
  }

  const resolveReferenceText = (citeId: number) => {
    if (anyCiteIds) return citeIdToText.get(citeId) ?? null;
    return itemNumberToText.get(citeId) ?? null;
  };

  const referenceTextToIndex = new Map<string, number>();
  const orderedReferences: string[] = [];
  const referenceFallback: string[] = [];

  const getIndexForCiteId = (citeId: number): number | null => {
    const text = resolveReferenceText(citeId);
    if (!text) return null;
    const existing = referenceTextToIndex.get(text);
    if (existing) return existing;
    const index = orderedReferences.length + 1;
    referenceTextToIndex.set(text, index);
    orderedReferences.push(text);
    return index;
  };

  const bodyHasCitations = CITE_BLOCK_REGEX.test(body);
  if (!bodyHasCitations) {
    const seen = new Set<string>();
    for (const item of items) {
      if (item.text.length === 0 || seen.has(item.text)) continue;
      seen.add(item.text);
      referenceFallback.push(item.text);
    }
  }

  const rewrittenBody = body.replace(
    /\[cite:\s*([^\]]+?)\]/gi,
    (_match, citeList) => {
      const citeIds = parseNumericIds(citeList);
      const indices = citeIds
        .map(getIndexForCiteId)
        .filter((value): value is number => value != null);
      const unique = [...new Set(indices)];
      if (unique.length === 0) return "";
      return `[${unique.join(", ")}]`;
    },
  );

  return {
    body: rewrittenBody.trimEnd(),
    headingLine,
    orderedReferences: bodyHasCitations ? orderedReferences : referenceFallback,
  };
}

export function cleanMolecularTumorBoardReportMarkdown(
  markdown: string,
): string {
  const normalized = stripSectionNumbersFromHeadings(
    normalizeNewlines(markdown).trim(),
  );
  if (normalized.length === 0) return normalized;

  const hasCiteBlocks = CITE_BLOCK_REGEX.test(normalized);
  const withoutSources = removeTrailingSourcesBlock(normalized);

  if (!hasCiteBlocks) return `${withoutSources.trim()}\n`;

  const cleaned = cleanCitationsAndReferences(withoutSources);
  if (!cleaned) {
    return withoutSources
      .replace(/\[cite:\s*([^\]]+?)\]/gi, (_match, citeList) => {
        const citeIds = parseNumericIds(citeList);
        return citeIds.length > 0 ? `[${citeIds.join(", ")}]` : "";
      })
      .trim();
  }

  const formattedReferences = cleaned.orderedReferences
    .map((ref) => formatReferenceItem(ref))
    .filter(Boolean)
    .map((ref, index) => `${index + 1}. ${ref}`)
    .join("\n");

  let result = cleaned.body.trimEnd();
  if (cleaned.headingLine.trim().length > 0) {
    result =
      result.length > 0
        ? `${result}\n\n${cleaned.headingLine}`
        : cleaned.headingLine;
    if (formattedReferences.trim().length > 0) {
      result = `${result}\n\n${formattedReferences}`;
    }
  }

  return `${removeTrailingSourcesBlock(result.trim())}\n`;
}
