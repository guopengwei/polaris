const PRIMARY_ONCOLOGY_PATTERNS = [
  /\bcancer\b/i,
  /\bcarcinoma\b/i,
  /\badenocarcinoma\b/i,
  /\bsarcoma\b/i,
  /\blymphoma\b/i,
  /\bleukemia\b/i,
  /\bmyeloma\b/i,
  /\bmelanoma\b/i,
  /\bglioma\b/i,
  /\bblastoma\b/i,
  /\bmesothelioma\b/i,
  /\bneoplasm\b/i,
  /\bmalignan(?:cy|t)\b/i,
  /\bmetasta(?:sis|tic)\b/i,
  /\btumou?r\b/i,
  /\bhcc\b/i,
  /\bhepatoma\b/i,
] as const;

export function selectPrimaryOncologyDiagnosis(values: readonly string[]) {
  for (const value of values) {
    if (typeof value !== "string") continue;
    const trimmed = value.trim();
    if (!trimmed) continue;
    const isOncologyDiagnosis = PRIMARY_ONCOLOGY_PATTERNS.some((pattern) =>
      pattern.test(trimmed),
    );
    if (!isOncologyDiagnosis) continue;
    return trimmed.slice(0, 190);
  }
  return null;
}
