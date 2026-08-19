const INLINE_MATH_PATTERN = /\$([^$\n]+)\$/gu;

function normalizeInlineMath(expression: string): string {
  return expression
    .replace(/\\(?:geq|ge)\b/gu, "≥")
    .replace(/\\(?:leq|le)\b/gu, "≤")
    .replace(/\\times\b/gu, "×")
    .replace(/\\pm\b/gu, "±")
    .replace(/\\%/gu, "%")
    .replace(/\\text\{([^{}]+)\}/gu, "$1")
    .replace(/[{}]/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
}

/**
 * Repairs a small, explicit set of common model-output artifacts without
 * changing the clinical wording of the report.
 */
export function normalizeDeepSearchReportMarkdown(markdown: string): string {
  return markdown
    .replace(INLINE_MATH_PATTERN, (_match, expression: string) =>
      normalizeInlineMath(expression),
    )
    .split(/\r?\n/u)
    .map((line) =>
      line
        // A generated bullet glyph after a Markdown marker renders as two
        // bullets. Keep the semantic Markdown marker only.
        .replace(/^(\s*(?:[-+*]|\d+\.)\s+)[•◦▪]\s*/u, "$1")
        // Models occasionally use an isolated asterisk as a prose separator.
        // It is not emphasis and otherwise leaks into both HTML and PDF.
        .replace(/\s+\*\s+(?=(?:\*\*)?[\p{Lu}])/gu, " — ")
        .replace(/[ \t]+$/u, ""),
    )
    .join("\n")
    .trim();
}
