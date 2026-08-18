export const TRIAL_CRITERION_REFERENCE_CONTRACT = "criterion-reference-v4";

export interface RegistryCriterion {
  id: string;
  text: string;
  normalizedText: string;
  kind?: "inclusion" | "exclusion";
}

export function normalizeRegistryCriterionText(value: string): string {
  return value.normalize("NFKC").replace(/\s+/gu, " ").trim().toLowerCase();
}

export function indexExplicitRegistryCriteria(
  value: string,
): RegistryCriterion[] {
  const lines = value.split(/\r?\n/u);
  const hasBullets = lines.some((line) =>
    /^\s*(?:[-*•]|\d+[.)])\s+(.+)$/u.test(line),
  );
  const hasKindHeadings = lines.some(
    (line) => isInclusionHeading(line) || isExclusionHeading(line),
  );
  let currentKind: RegistryCriterion["kind"];
  const sourceCriteria: Array<{
    text: string;
    kind?: RegistryCriterion["kind"];
  }> = [];

  if (hasBullets || hasKindHeadings) {
    for (const sourceLine of lines) {
      const line = sourceLine.trim();
      if (isInclusionHeading(line)) {
        currentKind = "inclusion";
        continue;
      }
      if (isExclusionHeading(line)) {
        currentKind = "exclusion";
        continue;
      }
      if (!line || isRegistryCriteriaHeading(line)) continue;
      const bullet = /^\s*(?:[-*•]|\d+[.)])\s+(.+)$/u.exec(sourceLine);
      if (hasBullets && !bullet) continue;
      const text = (bullet?.[1] ?? line).trim();
      if (text) sourceCriteria.push({ text, kind: currentKind });
    }
  } else {
    for (const paragraph of value.split(/\r?\n\s*\r?\n/u)) {
      const text = paragraph
        .split(/\r?\n/u)
        .map((line) => line.trim())
        .filter((line) => line && !isRegistryCriteriaHeading(line))
        .join(" ");
      if (text) sourceCriteria.push({ text });
    }
  }

  const criteria: RegistryCriterion[] = [];
  const seen = new Set<string>();
  for (const { text, kind } of sourceCriteria) {
    const normalizedText = normalizeRegistryCriterionText(text);
    if (seen.has(normalizedText)) continue;
    seen.add(normalizedText);
    criteria.push({
      id: `criterion:${criteria.length + 1}`,
      text,
      normalizedText,
      ...(kind ? { kind } : {}),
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

function isInclusionHeading(value: string): boolean {
  return /^(?:key\s+)?inclusion(?:\s+criteria)?\s*:?$/iu.test(value.trim());
}

function isExclusionHeading(value: string): boolean {
  return /^(?:key\s+)?exclusion(?:\s+criteria)?\s*:?$/iu.test(value.trim());
}
