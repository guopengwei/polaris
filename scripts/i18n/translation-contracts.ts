const PRESERVED_NAMES = [
  "Polaris",
  "DPATH PTE. LTD.",
  "ClinicalTrials.gov",
  "NCCN",
  "Google",
  "Cloudflare",
  "Cloudflare Workers",
  "Stripe",
  "Amazon",
  "EGFR",
  "HIPAA",
  "GDPR",
  "SOC 2",
  "ISO 27001",
] as const;

const TOKEN_PATTERNS = [
  /https?:\/\/[^\s<>"')\]]+/gu,
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/giu,
  /\]\(([^)\s]+)\)/gu,
  /\[(?:cite|citation|source|ref)[-_:.]?[A-Za-z0-9_.:-]*\]/giu,
  /\bNCT\d{8}\b/gu,
  /\b(?:p|c|g|r|n)\.[A-Za-z0-9_+*>=?-]+\b/gu,
  /\b(?:PMID|PMCID|DOI)[:\s]*[A-Za-z0-9./_-]+\b/gu,
] as const;

export function extractImmutableTokens(value: string): string[] {
  const names = PRESERVED_NAMES.flatMap((name) =>
    value.includes(name) ? [name] : [],
  );
  const structured = TOKEN_PATTERNS.flatMap((pattern) =>
    [...value.matchAll(pattern)].map((match) => match[1] ?? match[0]),
  );
  return [...names, ...structured].sort();
}

export function preservesImmutableTokens(
  source: string,
  translated: string,
): boolean {
  return (
    JSON.stringify(extractImmutableTokens(source)) ===
    JSON.stringify(extractImmutableTokens(translated))
  );
}
