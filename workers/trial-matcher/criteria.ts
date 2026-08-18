export const TRIAL_CRITERION_REFERENCE_CONTRACT = "criterion-reference-v3";

export interface RegistryCriterion {
  id: string;
  text: string;
  normalizedText: string;
}

export function normalizeRegistryCriterionText(value: string): string {
  return value.normalize("NFKC").replace(/\s+/gu, " ").trim().toLowerCase();
}

export function indexExplicitRegistryCriteria(
  value: string,
): RegistryCriterion[] {
  const criteria: RegistryCriterion[] = [];
  const seen = new Set<string>();

  for (const line of value.split(/\r?\n/u)) {
    const match = /^\s*(?:[-*•]|\d+[.)])\s+(.+)$/u.exec(line);
    const text = match?.[1]?.trim();
    if (!text) continue;

    const normalizedText = normalizeRegistryCriterionText(text);
    if (seen.has(normalizedText)) continue;
    seen.add(normalizedText);
    criteria.push({
      id: `criterion:${criteria.length + 1}`,
      text,
      normalizedText,
    });
  }

  return criteria;
}

export function formatRegistryCriteriaWithIds(value: string): string {
  const criteria = indexExplicitRegistryCriteria(value);
  if (criteria.length === 0) return value;

  const idsByText = new Map(
    criteria.map((criterion) => [criterion.normalizedText, criterion.id]),
  );

  return value
    .split(/\r?\n/u)
    .map((line) => {
      const match = /^(\s*(?:[-*•]|\d+[.)])\s+)(.+)$/u.exec(line);
      const text = match?.[2]?.trim();
      if (!match || !text) return line;

      const id = idsByText.get(normalizeRegistryCriterionText(text));
      return id ? `${match[1]}[${id}] ${text}` : line;
    })
    .join("\n");
}
