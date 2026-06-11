export function normalizeMarkdownText(value: string): string {
  return value.replace(/\s+/gu, " ").trim();
}

export function toMarkdown(value: string | null | undefined): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

export function hasMarkdownText(
  value: string | null | undefined,
): value is string {
  return typeof value === "string" && normalizeMarkdownText(value).length > 0;
}

export function escapeMarkdownTableCell(value: string): string {
  return normalizeMarkdownText(value).replaceAll("|", "\\|");
}

export function formatMarkdownLabel(value: string): string {
  return normalizeMarkdownText(value)
    .replaceAll("_", " ")
    .replace(/\b\w/gu, (match) => match.toUpperCase());
}

export function markdownHeading(
  level: 1 | 2 | 3 | 4 | 5 | 6,
  title: string,
): string {
  return `${"#".repeat(level)} ${normalizeMarkdownText(title)}`;
}

export function markdownBullet(content: string): string {
  return `- ${content}`;
}

export function markdownNumberedItem(index: number, content: string): string {
  return `${index + 1}. ${content}`;
}

export function markdownTable(
  headers: readonly string[],
  rows: readonly (readonly string[])[],
): string[] {
  return [
    `| ${headers.map(escapeMarkdownTableCell).join(" | ")} |`,
    `| ${headers.map(() => "---").join(" | ")} |`,
    ...rows.map((row) => `| ${row.map(escapeMarkdownTableCell).join(" | ")} |`),
  ];
}
