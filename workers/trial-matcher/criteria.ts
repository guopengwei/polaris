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
  const bulletCriteria = value.split(/\r?\n/u).flatMap((line) => {
    const match = /^\s*(?:[-*•]|\d+[.)])\s+(.+)$/u.exec(line);
    const text = match?.[1]?.trim();
    return text ? [text] : [];
  });
  const sourceCriteria =
    bulletCriteria.length > 0
      ? bulletCriteria
      : value
          .split(/\r?\n\s*\r?\n/u)
          .map((paragraph) =>
            paragraph
              .split(/\r?\n/u)
              .map((line) => line.trim())
              .filter((line) => line && !isRegistryCriteriaHeading(line))
              .join(" "),
          )
          .filter(Boolean);

  const criteria: RegistryCriterion[] = [];
  const seen = new Set<string>();
  for (const text of sourceCriteria) {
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

  const hasBulletCriteria = value
    .split(/\r?\n/u)
    .some((line) => /^\s*(?:[-*•]|\d+[.)])\s+(.+)$/u.test(line));
  if (!hasBulletCriteria) {
    return criteria
      .map((criterion) => `[${criterion.id}] ${criterion.text}`)
      .join("\n");
  }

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

function isRegistryCriteriaHeading(value: string): boolean {
  return /^(?:(?:key\s+)?(?:inclusion|exclusion|eligibility)(?:\s+and\s+exclusion)?\s+criteria|criteria)\s*:?$/iu.test(
    value,
  );
}
