// The shared PDF renderer accepts Markdown. Keep uploaded excerpts inside
// a literal block the input cannot close, even if it contains code fences.
export function literalExcerpt(quote: string) {
  const fence = "~".repeat(
    1 + Math.max(2, ...(quote.match(/~+/g) ?? []).map((match) => match.length)),
  );
  return [fence, quote, fence].join("\n");
}
