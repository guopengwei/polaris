const MARKDOWN_HINTS = [
  /^#{1,6}\s/m, // headings
  /```/, // code fences
  /`[^`]+`/, // inline code
  /\*\*[^*]+\*\*/, // bold
  /__[^_]+__/, // bold alt
  /\*[^*\n]+\*/, // italic
  /^\s*([-*+]|\d+\.)\s+/m, // lists
  /^\s*>\s+/m, // blockquotes
  /\[[^\]]+\]\([^)]+\)/, // links
  /!\[[^\]]*\]\([^)]+\)/, // images
  /\$\$[\s\S]*\$\$/, // math blocks
  /\n{2,}/, // multiple paragraphs separated by blank lines
  /^\|.+\|$/m, // table rows
] as const;

export function looksLikeMarkdown(value: string) {
  return MARKDOWN_HINTS.some((pattern) => pattern.test(value));
}
